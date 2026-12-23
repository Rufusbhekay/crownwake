import {test} from "node:test";
import assert from "node:assert/strict";
import {createLobbies} from "../tools/lobby.mjs";
import {hordeProfiles} from "../horde-menu.js";

test("the two players see each other's chosen horde and can leave", () => {
  const lobby = createLobbies();
  const first = lobby({action:"create", horde:1});
  assert.match(first.code, /^[A-Z0-9]{6}$/);
  const second = lobby({action:"join", horde:4, code:first.code});
  assert.equal(second.peer, 1);
  assert.notEqual(second.token, first.token);
  assert.equal(lobby({...first, action:"poll"}).peer, 4);
  assert.match(lobby({action:"join", code:first.code, horde:2}).error, /full/);
  lobby({...second, action:"leave"});
  assert.equal(lobby({...first, action:"poll"}).peer, null);
  assert.equal(lobby({action:"join", code:first.code, horde:2}).peer, 1);
});

test("expired, missing or invalid rooms do not register players", () => {
  let time = 0;
  const lobby = createLobbies(() => time);
  assert.ok(lobby({action:"create", horde:hordeProfiles.length+1}).error);
  for (const {id} of hordeProfiles) {
    const host = lobby({action:"create", horde:id});
    assert.ok(host.code);
    time += 61000;
    assert.ok(lobby({...host, action:"poll"}).error);
    assert.ok(lobby({action:"join", code:host.code, horde:1}).error);
  }
});
