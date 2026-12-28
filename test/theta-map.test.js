import test from "node:test";
import assert from "node:assert/strict";
import { createMapFeed } from "../theta-map.js";

test("map rejects oversized upstream pages", async () => {
  const load = createMapFeed(async () => Response.json({
    data: Array(101).fill({slug:"sample",name:"Sample",point:{lat:55,lng:10}}),
    page:{hasMore:false},
  }));
  assert.deepEqual(await load(), {local:true});
});

test("map shares downloads, follows cursors and only returns map fields", async () => {
  let calls = 0;
  const load = createMapFeed(async (url) => {
    if (url.includes("/groups?")) return Response.json({data:[],page:{hasMore:false}});
    const cursor = new URL(url).searchParams.get("cursor");
    calls++;
    assert.equal(cursor, calls === 1 ? null : "a+b");
    return Response.json({
      data: [{ slug: String(calls), name: "Test", point: {lat: 55, lng: 10}, imageUrl: "unused" }],
      page: { hasMore: !cursor, nextCursor: "a+b" },
    });
  });
  const [a,b] = await Promise.all([load(),load()]);
  assert.equal(a,b);
  assert.equal(await load(),a);
  assert.equal(calls,2);
  assert.equal(a.groups.length,2);
  assert.deepEqual(a.groups[1], { title:"Test", lat:55, lng:10, url:"https://app.theta.dk/grupper/2" });
});

test("incomplete map falls back locally without repeated requests", async () => {
  let calls = 0;
  const load = createMapFeed(async (url) => {
    if (url.includes("/groups?")) return Response.json({data:[],page:{hasMore:false}});
    calls++;
    return Response.json({data:[],page:{hasMore:true,nextCursor:"same"}});
  });
  assert.deepEqual(await load(), {local:true});
  assert.deepEqual(await load(), {local:true});
  assert.equal(calls,2);
});

test("area fallback uses known places, skips unknowns and prefers exact pins", async () => {
  const load = createMapFeed(async url => Response.json({
    data: url.includes("/groups?") ? [
      {name:"Duplicate", slug:"one", baseLocation:"land:dk"},
      {name:"Area", slug:"two", baseLocation:"postnummer:2100", staff:["unused"]},
      {name:"Unknown", slug:"three", baseLocation:"unknown"},
    ] : [{name:"Exact", slug:"one", point:{lat:55,lng:11}}],
    page:{hasMore:false},
  }));
  const {groups} = await load();
  assert.equal(groups.length,2);
  assert.equal(groups[0].title,"Exact");
  assert.equal(groups[0].area,undefined);
  assert.equal(groups[1].area,"2100 København Ø");
  assert.equal(groups[1].areaType,"postnummer");
  assert.equal(groups[1].staff,undefined);
});
