/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { JsonFields } from "../../scripts/angular/json-fields.ts";
import CommandFailedException from "../../scripts/command-failed.exception.ts";

const SOURCE = "sample.json";

describe("JsonFields", () => {
  it("reads a prototype name such as constructor as missing", () => {
    const fields = JsonFields.parse("{\"name\": \"kit\"}", SOURCE);

    assert.equal(fields.has("constructor"), false);
    assert.equal(fields.has("toString"), false);
    assert.equal(fields.holdsObject("constructor"), false);
    assert.throws(() => fields.object("constructor"), new CommandFailedException("sample.json, constructor, is not a JSON object."));
    assert.throws(() => fields.text("toString"), new CommandFailedException("sample.json has no text toString."));
  });

  it("reads __proto__ as missing when the object has no own field of that name", () => {
    const fields = JsonFields.parse("{\"name\": \"kit\"}", SOURCE);

    assert.equal(fields.has("__proto__"), false);
    assert.equal(fields.holdsObject("__proto__"), false);
    assert.throws(() => fields.object("__proto__"), new CommandFailedException("sample.json, __proto__, is not a JSON object."));
  });

  it("reads an own __proto__ field, which JSON.parse makes, as its value", () => {
    const fields = JsonFields.parse("{\"__proto__\": {\"count\": 2}}", SOURCE);

    assert.deepEqual([fields.names(), fields.has("__proto__"), fields.holdsObject("__proto__"), fields.object("__proto__").count("count")], [["__proto__"], true, true, 2]);
  });

  it("reads an own field named for a prototype name", () => {
    const fields = JsonFields.parse("{\"constructor\": \"kit\", \"toString\": {\"count\": 2}}", SOURCE);

    assert.equal(fields.has("constructor"), true);
    assert.equal(fields.text("constructor"), "kit");
    assert.equal(fields.object("toString").count("count"), 2);
  });

  it("reads each kind of own field, and a null field as missing", () => {
    const fields = JsonFields.parse("{\"count\": 3, \"number\": 1.5, \"flag\": true, \"list\": [1, 2], \"empty\": null}", SOURCE);

    assert.deepEqual([fields.count("count"), fields.number("number"), fields.flag("flag"), fields.counts("list")], [3, 1.5, true, [1, 2]]);
    assert.deepEqual([fields.has("count"), fields.has("empty"), fields.has("missing")], [true, false, false]);
  });
});
