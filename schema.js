// Where chamber data lives in the page's database.
//
// Every bubble, reply and member ever saved is filed under these names.
// Renaming or removing one makes the app stop seeing that data, so these
// names are locked: tools/check-schema.mjs compares them with schema.lock.json
// on every commit and on GitHub, and refuses any change that isn't purely an
// addition. To store something new, add a new name; never change an old one.
const STORE = Object.freeze({
  version: 1,

  // one collection per chamber, and the docs inside it
  room: code => "room-" + code,
  meta: "meta",
  member: uid => "member-" + uid,
  player: uid => "player-" + uid,
  bubblePrefix: "b-",
  replyPrefix: "r-",

  // per-person docs
  userIndex: uid => `data/users/${uid}/index`,
  userProgress: uid => `data/users/${uid}/progress`,
  userFeed: (uid, code) => `data/users/${uid}/feed-${code}`,

  // full paths for docs inside a chamber
  metaDoc: code => `room-${code}/meta`,
  memberDoc: (code, uid) => `room-${code}/member-${uid}`,
  playerDoc: (code, uid) => `room-${code}/player-${uid}`,
  roomDoc: (code, id) => `room-${code}/${id}`
});
