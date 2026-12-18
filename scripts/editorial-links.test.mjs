import assert from "node:assert/strict";
import test from "node:test";
import { applyEditorialLinkPolicy, classifyLink, cleanLinkAttributes, resolveLinkRel } from "../src/lib/content/editorial-links.ts";

test("brand links are nofollow, including new brands with matching names", () => {
  for (const [url, label] of [["https://synup.com/blog", "Synup"], ["https://yext.com", "Yext"], ["https://inventive.ai", "Inventive"], ["https://acme.example", "Acme"], ["https://other.example/pricing", "Plans"]]) {
    assert.equal(classifyLink(url, label), "brand");
    assert.equal(resolveLinkRel(url, label, "noopener"), "noopener nofollow");
  }
});
test("authority and internal references stay follow", () => {
  for (const href of ["https://support.google.com/business", "https://www.bls.gov", "https://mit.edu", "https://schema.org", "https://reuters.com", "https://businesslistingmanagement.com/blog", "/blog", "#section", "mailto:a@example.com"]) {
    assert.equal(resolveLinkRel(href, "source", "noopener nofollow"), "noopener");
  }
  assert.notEqual(classifyLink("https://google.com.fake.example", "Fake"), "authority");
  assert.equal(classifyLink("https://www.google.com/url?q=https%3A%2F%2Fsynup.com%2F", "Synup"), "brand");
});
test("manual classification preserves references and unknown citations", () => {
  assert.equal(resolveLinkRel("https://synup.com/research", "Study", "", "reference"), "");
  assert.equal(resolveLinkRel("https://new.example/article", "Study", "", "brand"), "nofollow");
  assert.equal(resolveLinkRel("https://new.example/article", "Study"), "nofollow");
  assert.equal(resolveLinkRel("https://google.com", "Google", "", "brand"), "");
  assert.equal(resolveLinkRel("https://synup.com", "Ad", "sponsored nofollow", "reference"), "sponsored nofollow");
});
test("HTML conversion preserves links, unrelated attributes, text and rel flags", () => {
  const raw = '<p><a class="x" data-href="wrong" href="https://synup.com?q=a&amp;b=c" rel="noopener" title="a > b"><strong>Synup</strong></a> <a href="https://support.google.com/business">Google</a> <a href="/blog">Internal</a></p>';
  const expected = '<p><a class="x" data-href="wrong" href="https://synup.com?q=a&amp;b=c" title="a > b" rel="noopener nofollow"><strong>Synup</strong></a> <a href="https://support.google.com/business">Google</a> <a href="/blog">Internal</a></p>';
  assert.equal(applyEditorialLinkPolicy(raw), expected);
  assert.equal(applyEditorialLinkPolicy(expected), expected);
});
test("editor cleaning retains manual policy and rel across save", () => {
  const raw = '<a onclick="alert(1)" href="https://synup.com?q=1&amp;x=2" data-link-policy="reference" rel="noopener nofollow">Synup</a>';
  const out = applyEditorialLinkPolicy(cleanLinkAttributes(raw));
  assert.match(out, /data-link-policy="reference"/);
  assert.match(out, /href="https:\/\/synup.com\?q=1&amp;x=2"/);
  assert.doesNotMatch(out, /nofollow|onclick/);
  assert.match(applyEditorialLinkPolicy(cleanLinkAttributes('<a href="https://unknown.example" data-link-policy="brand">product</a>')), /rel="nofollow"/);
});


test("preserve sibling editorial references and independent review-directory citations", () => {
  for (const href of ["https://locallistingsmanagement.co/article", "https://miidasu.co/blog/guide", "https://www.g2.com/categories/local-listing-management", "https://www.capterra.com/directory/33515/"]) assert.equal(resolveLinkRel(href, "source"), "");
});

test("acquired vendor links and platform landing pages are classified as brand links", () => { assert.equal(resolveLinkRel("https://www.alchemer.com/chatmeter/","official Chatmeter by Alchemer platform page"),"nofollow"); assert.equal(resolveLinkRel("https://newvendor.example/platform/","Capabilities"),"nofollow"); });

test("every unfamiliar external vendor defaults to nofollow, verified authorities stay follow",()=>{
  for (const href of ["https://staragile.com/devops/devops-certification-training","https://support.workvivo.com/hc/en-us/articles/abc","https://www.microsoft.com/en-us/microsoft-viva/pricing","https://apple.com/newsroom/2026/03/business-product","https://get.nicejob.com/","https://data-axle.com/marketing-solutions/local-listings-management/","https://unknown-training-corp.example/insights/guide","https://google.com.fake.example/research","https://www.inventive.ai/case-studies/example","https://www.google.com/url?q=https%3A%2F%2Fstaragile.com%2F"]) {
    const html='<a href="'+href+'">Documentation or reference</a>';
    assert.match(applyEditorialLinkPolicy(html),/rel="nofollow"/,href);
  }
  for (const href of ["https://support.google.com/business","https://www.canada.ca/en/competition-bureau","https://www.iso.org/standard/27001","https://www.ama-assn.org/practice/ethics","https://www.americanbar.org/groups/","https://www.capterra.com/local-seo-tools-software/","https://www.gallup.com/workplace/349484/state-of-the-global-workplace.aspx","https://www.microsoft.com/en-us/worklab/work-trend-index","https://learn.microsoft.com/en-us/training/","https://support.apple.com/guide/apple-business-connect","https://www.w3.org/TR/WCAG22/"]) {
    const html='<a href="'+href+'">Source</a>';
    assert.equal(applyEditorialLinkPolicy(html),html,href);
  }
});
