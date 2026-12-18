import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";
registerHooks({resolve(specifier,context,nextResolve){
  if (specifier.startsWith("@/lib/")) return nextResolve(new URL("../src/"+specifier.slice(2)+".ts",import.meta.url).href,context);
  return nextResolve(specifier,context);
}});
const { cleanArticleHtml } = await import("../src/lib/cms/gdoc.ts");
const { applyEditorialLinkPolicy } = await import("../src/lib/content/editorial-links.ts");
test("real BLM CMS save cleaner persists manual controls and automatic nofollow",()=>{
  const editor='<p><a href="https://staragile.com/devops" data-link-policy="brand">StarAgile training</a> <a href="https://new-company.example/blog">Unrecognized brand</a> <a href="https://source.example/research" data-link-policy="reference">Approved reference</a> <a href="https://support.google.com/business" rel="nofollow">Google guidance</a></p>';
  const saved=cleanArticleHtml(editor,{title:"Draft",fillEmptyAlts:false});
  assert.match(saved,/href="https:\/\/staragile.com\/devops"[^>]*data-link-policy="brand"[^>]*rel="nofollow"|href="https:\/\/staragile.com\/devops"[^>]*rel="nofollow"[^>]*data-link-policy="brand"/);
  assert.match(saved,/href="https:\/\/new-company.example\/blog"[^>]*rel="nofollow"/);
  assert.match(saved,/href="https:\/\/source.example\/research"[^>]*data-link-policy="reference"/);
  assert.doesNotMatch(saved,/href="https:\/\/source.example\/research"[^>]*nofollow/);
  assert.doesNotMatch(saved,/href="https:\/\/support.google.com\/business"[^>]*nofollow/);
  assert.equal(applyEditorialLinkPolicy(saved),saved);
});
