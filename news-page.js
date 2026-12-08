(function () {
  "use strict";
  var archive = document.getElementById("news-archive-list");
  var archiveStatus = document.getElementById("news-archive-status");
  var article = document.getElementById("news-article");
  var toc = document.getElementById("news-toc");
  var search = document.getElementById("news-search");
  var posts = [];
  var selectedId = new URLSearchParams(location.search).get("post") || "";

  function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function date(value) {
    if (!value) return "";
    var parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? "" : parsed.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  }
  function addToc(text, id, kind) {
    var link = make("a", kind === "character" ? "news-toc-character" : "", text);
    link.href = "#" + id;
    toc.appendChild(link);
  }
  function renderArticle(post) {
    article.replaceChildren();
    toc.replaceChildren();
    if (!post) { article.appendChild(make("p", "news-page-status", "Select an announcement to read.")); return; }
    document.title = post.title + " | Naruto-Arena";
    var back = make("a", "news-article-back", "Browse all announcements");
    back.href = "#news-archive-heading";
    article.appendChild(back);
    if (post.supportersOnly) article.appendChild(make("span", "news-supporters-tag", "Supporters only"));
    article.appendChild(make("h1", "news-article-title", post.title || "Untitled announcement"));
    var meta = make("div", "news-article-meta");
    var published = date(post.updatedAt || post.createdAt);
    meta.appendChild(window.ArenaNewsAuthor.create(post.author || "Unknown"));
    if (published) {
      var publishedDate = make("time", "news-article-date", published);
      publishedDate.dateTime = post.updatedAt || post.createdAt;
      meta.appendChild(publishedDate);
    }
    article.appendChild(meta);
    var body = make("div", "news-article-body");
    var content = window.ArenaNewsRender.renderBody(post, { headingTag: "h2", onSection: function (label, id, kind) { addToc(label, id, kind); } });
    if (content.childNodes.length) body.appendChild(content);
    else body.appendChild(make("p", "", "This announcement has no content yet."));
    article.appendChild(body);
    document.querySelector(".news-on-page").hidden = !toc.childNodes.length;
  }
  function renderArchive() {
    archive.replaceChildren();
    var term = search.value.trim().toLowerCase();
    var filtered = posts.filter(function (post) { return !term || String(post.title || "").toLowerCase().includes(term); });
    if (!filtered.length && posts.length) { archiveStatus.textContent = "No matching announcements."; return; }
    archiveStatus.textContent = "";
    filtered.forEach(function (post) {
      var control = make("button", "news-archive-link");
      control.type = "button";
      if (post.id === selectedId) control.setAttribute("aria-current", "true");
      control.appendChild(make("span", "news-archive-date", date(post.updatedAt || post.createdAt)));
      control.appendChild(make("span", "news-archive-title", post.title || "Untitled announcement"));
      if (post.supportersOnly) control.appendChild(make("span", "news-supporters-tag", "Supporters only"));
      control.addEventListener("click", function () {
        selectedId = post.id;
        history.replaceState(null, "", "news.html?post=" + encodeURIComponent(selectedId));
        renderArticle(post);
        renderArchive();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      archive.appendChild(control);
    });
  }
  async function load() {
    archiveStatus.textContent = "Loading announcements…";
    delete archiveStatus.dataset.state;
    try {
      var response = await window.ArenaSession.fetch("/api/news", { credentials: "same-origin" });
      var data = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(data.error || "Unable to load announcements.");
      posts = Array.isArray(data.posts) ? data.posts : [];
      if (!posts.length) {
        archiveStatus.textContent = "No announcements have been published yet.";
        article.replaceChildren(make("p", "news-page-status", "Check back for game news and balance updates."));
        return;
      }
      var selected = posts.find(function (post) { return post.id === selectedId; }) || posts[0];
      selectedId = selected.id;
      renderArchive();
      renderArticle(selected);
    } catch (error) {
      archiveStatus.textContent = error.message || "Unable to load announcements.";
      archiveStatus.dataset.state = "error";
      article.replaceChildren(make("p", "news-page-status", "Announcements are unavailable right now."));
      var retry = make("button", "news-page-retry", "Try again");
      retry.type = "button";
      retry.addEventListener("click", load);
      article.appendChild(retry);
    }
  }
  search.addEventListener("input", renderArchive);
  load();
}());
