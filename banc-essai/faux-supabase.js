/* ====== UN SUPABASE DE POCHE, POUR ÉPROUVER LE COMPTE ======
   On ne teste pas Supabase — ce n'est pas notre code, et le proxy du bac à
   sable ne laisse de toute façon pas sortir. On teste TOUT LE RESTE : la
   connexion par code, le refus d'un mauvais code, la fusion, le conflit entre
   deux téléphones, et la règle qui compte plus que tout — se connecter ne
   retire jamais rien.

   Ce fichier est un TEXTE, pas un module : le banc l'injecte à la place du
   script CDN de Supabase, exactement comme hub.js le fait pour le temps réel.
   Il reproduit les seules signatures dont le jeu se sert, et la sémantique de
   poser_sauvegarde() telle qu'elle est écrite dans comptes/table.sql : une
   écriture qui n'annonce pas la bonne révision ne touche à rien. */
module.exports = `
(function(){
  /* L'état du « serveur », visible du banc pour être semé et relu. */
  window.__faux = {
    table: true,           // la table « sauvegardes » existe-t-elle ?
    google: false,         // le fournisseur Google est-il ouvert ?
    ligne: null,           // { id, donnees, revision }
    codeAttendu: "123456",
    courriel: "",
    poses: 0,              // combien d'appels à poser_sauvegarde
    conflitUneFois: false, // simule un autre téléphone qui écrit entre-temps
    refuseAuDela: 0,       // (v435) le serveur refuse une sauvegarde plus longue (caractères) : 0, jamais
    coupe: false,          // (v435) pas de réseau : les appels échouent sans code
    refus: 0               // combien de fois il a refusé
  };
  var session = null, ecouteurs = [];
  function previens(evt){ ecouteurs.forEach(function(cb){ try{ cb(evt, session); }catch(e){} }); }

  function promesse(v){ return { then:function(r){ return Promise.resolve(v).then(r); },
                                 catch:function(){ return this; } }; }
  function requete(table, F){
    var col = "", filtre = null;
    var q = {
      select:function(c){ col = c; return q; },
      insert:function(){ return promesse({ data:null, error:null }); },
      eq:function(k,v){ filtre = v; return q; },
      /* lenteur : la sonde met ce temps à revenir, comme sur un vrai réseau. */
      limit:function(){ var v = sondage(table, F);
        if(!F.lenteur) return promesse(v);
        return { then:function(r){ return new Promise(function(z){ setTimeout(function(){ z(v); }, F.lenteur); }).then(r); },
                 catch:function(){ return this; } }; },
      maybeSingle:function(){ return promesse(lecture(table, F, filtre)); },
      then:function(r){ return Promise.resolve(sondage(table, F)).then(r); }
    };
    return q;
  }
  function sondage(table, F){
    if(table !== "sauvegardes") return { data:[], error:null };
    if(!F.table) return { data:null, error:{ code:"42P01", message:"relation does not exist" } };
    return { data:[], error:null };          // la règle RLS filtre tout : liste vide
  }
  function lecture(table, F, id){
    if(!F.table) return { data:null, error:{ code:"42P01", message:"relation does not exist" } };
    if(!F.ligne) return { data:null, error:null };
    return { data:{ donnees:F.ligne.donnees, revision:F.ligne.revision, maj:F.ligne.maj }, error:null };
  }

  window.supabase = {
    createClient:function(){
      var F = window.__faux;
      return {
        from:function(t){ return requete(t, F); },
        rpc:function(nom, args){
          if(nom !== "poser_sauvegarde") return promesse({ data:null, error:{ message:"inconnue" } });
          F.poses++;
          if(F.coupe) return promesse({ data:null, error:{ message:"TypeError: Failed to fetch" } });
          if(F.refuseAuDela && JSON.stringify(args.p_donnees).length > F.refuseAuDela){
            F.refus++;
            return promesse({ data:null, error:{ code:"P0001", message:"sauvegarde trop grande" } });
          }
          if(!session) return promesse({ data:null, error:{ message:"non connecté" } });
          /* Un autre téléphone est passé juste avant nous : la révision du
             serveur avance sans nous, et notre écriture doit être refusée. */
          if(F.conflitUneFois && F.ligne){
            F.conflitUneFois = false;
            F.ligne.revision++;              // l'autre téléphone vient d'écrire
            return promesse({ data:{ ecrit:false, revision:F.ligne.revision, donnees:F.ligne.donnees }, error:null });
          }
          var rev = F.ligne ? F.ligne.revision : 0;
          if(rev !== (args.p_revision|0)){
            return promesse({ data:{ ecrit:false, revision:rev, donnees:(F.ligne?F.ligne.donnees:null) }, error:null });
          }
          /* La vraie table date chaque écriture (maj = now()) : le faux aussi.
             Les données passent par JSON, comme sur le réseau. */
          F.ligne = { id:session.user.id, donnees:JSON.parse(JSON.stringify(args.p_donnees)), revision:rev + 1, maj:new Date().toISOString() };
          return promesse({ data:{ ecrit:true, revision:F.ligne.revision }, error:null });
        },
        channel:function(){ var c={ on:function(){return c;}, subscribe:function(cb){ if(cb) cb("SUBSCRIBED"); return c; },
                                    track:function(){return Promise.resolve();}, untrack:function(){return Promise.resolve();},
                                    send:function(){return Promise.resolve();}, unsubscribe:function(){return Promise.resolve();} }; return c; },
        removeChannel:function(){ return Promise.resolve("ok"); },
        auth:{
          getSession:function(){ return Promise.resolve({ data:{ session:session } }); },
          onAuthStateChange:function(cb){ ecouteurs.push(cb); return { data:{ subscription:{ unsubscribe:function(){} } } }; },
          /* erreurEnvoi / erreurCode : la panne que le banc veut voir, telle
             que Supabase la rend (status, code, name). */
          /* lenteurEnvoi : Gmail met ce temps à faire partir le mail. */
          signInWithOtp:function(o){
            var F = window.__faux;
            var rep = F.erreurEnvoi ? { data:{ user:null, session:null }, error:F.erreurEnvoi } : { error:null };
            if(!F.erreurEnvoi) F.courriel = o.email;
            return F.lenteurEnvoi ? new Promise(function(z){ setTimeout(function(){ z(rep); }, F.lenteurEnvoi); }) : Promise.resolve(rep); },
          verifyOtp:function(o){
            if(window.__faux.erreurCode) return Promise.resolve({ data:{ user:null, session:null }, error:window.__faux.erreurCode });
            if(String(o.token) !== window.__faux.codeAttendu) return Promise.resolve({ error:{ name:"AuthApiError", status:403, code:"otp_expired", message:"Token has expired or is invalid" } });
            session = { user:{ id:"11111111-2222-3333-4444-555555555555", email:o.email } };
            previens("SIGNED_IN");
            return Promise.resolve({ error:null });
          },
          signInWithOAuth:function(){
            if(!window.__faux.google) return Promise.resolve({ error:{ message:"Unsupported provider: provider is not enabled" } });
            session = { user:{ id:"11111111-2222-3333-4444-555555555555", email:"google@essai.test" } };
            previens("SIGNED_IN");
            return Promise.resolve({ error:null });
          },
          signOut:function(){ session = null; previens("SIGNED_OUT"); return Promise.resolve({ error:null }); }
        }
      };
    }
  };
})();
`;
