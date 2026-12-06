/* The Rope · Interview Specialist — interviewer media (read by js/rope-video.js).

   The interview room puts a human interviewer on the tile in one of three ways,
   tried in this order:

   1. live   — a streaming video avatar (HeyGen Interactive Avatar or compatible)
               behind the project's own endpoint (functions/api/rope/avatar), so the
               provider key stays on the server. Set `live.enabled = true` once the
               key is configured and the avatar/voice ids below are filled in. The
               interviewer then speaks each question as real video, lips in sync.
   2. clips  — recorded footage of a real interviewer, one clip per line and language:
               `greet`, `bridge:<good|thin|any>:<n>`, `brief:<case id>`, `q:<question id>`,
               `farewell`, plus an optional silent `idle` loop of the interviewer listening.
               docs/rope-video/README.md is the recording kit (casting, consent, set, the
               script of every line); scripts/rope/import-clips.js turns the recordings into
               web clips and writes them into the block between the clips markers below.
               Lines without a clip are read by the voice.
   3. voice  — the still portrait (a plain crop of one of the project's photographs,
               shown as a photograph) with the browser's speech engine, live captions
               and a speaking indicator. This is the mode the prototype runs in.

   Nothing here animates a photograph: a mode either plays real video or shows the
   photograph as it is, and the tile says which ("Virtual interviewer · photo + voice"). */
window.MT_ROPE_SIM_MEDIA = {
  "kind": "video-interviewer",
  "disclosure": { "en": "Virtual interviewer · simulation", "id": "Pewawancara virtual · simulasi" },
  "syntheticAnimation": false,
  "syntheticVoice": true,
  /* the provider key and the per-persona avatar/voice ids are environment variables of the
     Pages project (see functions/api/rope/avatar); nothing secret is declared here */
  "live": { "enabled": false, "endpoint": "/api/rope/avatar", "provider": "heygen" },
  "personas": {
    "hr":      { "still": "../../assets/rope/interviewers/hr-portrait.jpg",      "clips": {} },
    "manager": { "still": "../../assets/rope/interviewers/manager-portrait.jpg", "clips": {} },
    "exec":    { "still": "../../assets/rope/interviewers/exec-portrait.jpg",    "clips": {} }
  },
  /* clips:begin (written by scripts/rope/import-clips.js; edit by re-running it) */
  "recorded": {},
  /* clips:end */
  /* The still portraits are crops of photographs uploaded to the repository by its owner
     (assets/asset-manifest.json: negotiation.jpg, early-professional-pic.jpg, visibility.jpg).
     Their licence and model release follow the source photographs. */
  "consent": {
    "hr":      { "source": "assets/negotiation.jpg",            "status": "follows source" },
    "manager": { "source": "assets/early-professional-pic.jpg", "status": "follows source" },
    "exec":    { "source": "assets/visibility.jpg",             "status": "follows source" }
  }
};
