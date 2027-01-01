import assert from "node:assert/strict";
import { translate, resolveLocale, localeDirection } from "../lib/i18n/locale";
import {
  canManageLinkedImages,
  imageRoles,
  linkedImageEditorPath,
} from "../lib/admin/linked-images";
import { chooseEventCover, type EventCover } from "../lib/events/event-cover";

assert.equal(resolveLocale("he"), "he");
assert.equal(resolveLocale("invalid"), "en");
assert.equal(localeDirection("he"), "rtl");
assert.equal(localeDirection("en"), "ltr");
assert.equal(translate("Events", "he"), "תחרויות");
assert.equal(translate("Events", "en"), "Events");
assert.equal(translate(" Billy Bolt ", "he"), " Billy Bolt ");
assert.equal(translate("toString", "he"), "toString");
assert.equal(
  translate("Apr 17, 2027 - Apr 18, 2027", "he"),
  "17 אפר׳ 2027 - 18 אפר׳ 2027",
);
assert.equal(translate("Winner: Billy Bolt", "he"), "מנצח: Billy Bolt");
assert.equal(translate("27–31 July 2027", "he"), "27–31 יולי 2027");
assert.equal(canManageLinkedImages("EVENT", "owner"), true);
assert.equal(canManageLinkedImages("RIDER", "admin"), true);
assert.equal(canManageLinkedImages("EVENT", "reviewer"), false);
assert.equal(canManageLinkedImages("RIDER", "viewer"), false);
assert.deepEqual(imageRoles("EVENT"), ["HERO", "COVER", "GALLERY"]);
assert.deepEqual(imageRoles("RIDER"), ["PROFILE", "GALLERY"]);
assert.equal(linkedImageEditorPath("EVENT", "a/b"), "/admin/events/a%2Fb");
const poster: EventCover = {
  kind: "poster",
  url: "https://example.com/poster.jpg",
  context: "Poster",
  photoYear: 2027,
  credit: null,
  licenseUrl: null,
  sourceUrl: null,
  licenseLabel: null,
};
assert.equal(
  chooseEventCover([poster], 2027, "https://example.com/manual.jpg")?.kind,
  "manual",
);
assert.equal(chooseEventCover([poster], 2027)?.kind, "poster");
console.log("Language and content editor tests passed.");
