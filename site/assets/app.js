/* Simple storefront: /:customerId, /:customerId/:productId, /:customerId/privacy, /:customerId/terms */
(function () {
  "use strict";

  var CFG = window.STORE_CONFIG;
  var app = document.getElementById("app");
  var footer = document.getElementById("footer");
  var sticky = document.getElementById("sticky-cta");
  var PRIVACY_UPDATED = "5 December 2026"; // change when you edit the policy text
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  // ---------- data ----------
  function rpc(name, body) {
    return fetch(CFG.SUPABASE_URL + "/rest/v1/rpc/" + name, {
      method: "POST",
      headers: {
        apikey: CFG.SUPABASE_KEY,
        "Content-Type": "application/json",
        "Content-Profile": "public",
        "Accept-Profile": "public"
      },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error("Request failed (" + r.status + ")");
      return r.json();
    });
  }

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function money(n) {
    if (n == null || n === "") return "";
    var v = Number(n);
    return CFG.CURRENCY + " " + v.toLocaleString("en-LK", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }
  // WhatsApp-style formatting: *bold*, _italic_, ~strike~, newlines
  function rich(text, vars) {
    var t = String(text || "");
    if (vars) Object.keys(vars).forEach(function (k) { t = t.split("{" + k + "}").join(vars[k]); });
    t = esc(t)
      .replace(/\*([^*\n]+)\*/g, "<strong>$1</strong>")
      .replace(/(^|\s)_([^_\n]+)_(?=\s|$)/g, "$1<em>$2</em>")
      .replace(/~([^~\n]+)~/g, "<s>$1</s>");
    return t.split(/\n{2,}/).map(function (p) { return "<p>" + p.replace(/\n/g, "<br>") + "</p>"; }).join("");
  }
  function intlPhone(phone) {
    var d = String(phone || "").replace(/\D/g, "");
    if (!d) return "";
    if (d.charAt(0) === "0") d = CFG.COUNTRY_CODE + d.slice(1);
    else if (d.length <= 9) d = CFG.COUNTRY_CODE + d;
    return d;
  }
  function telHref(phone) { var p = intlPhone(phone); return p ? "tel:+" + p : ""; }
  function waHref(phone, msg) {
    var p = intlPhone(phone);
    return p ? "https://wa.me/" + p + (msg ? "?text=" + encodeURIComponent(msg) : "") : "";
  }
  function deliveryText(days) {
    if (!days) return "";
    return /day/i.test(days) ? days : days + " days";
  }
  function setMeta(title, desc) {
    document.title = title;
    var m = document.querySelector('meta[name="description"]');
    if (m && desc) m.setAttribute("content", desc.slice(0, 160));
  }
  function icon(name) {
    var p = {
      wa: '<path d="M20.5 3.5A11 11 0 0 0 3.2 17.3L2 22l4.8-1.3A11 11 0 0 0 20.5 3.5Zm-8.5 17a9 9 0 0 1-4.6-1.3l-.3-.2-2.9.8.8-2.8-.2-.3a9 9 0 1 1 7.2 3.8Zm5-6.7c-.3-.1-1.6-.8-1.9-.9-.3-.1-.4-.1-.6.1l-.9 1.1c-.2.2-.3.2-.6.1a7.4 7.4 0 0 1-3.6-3.2c-.3-.5.3-.4.8-1.4.1-.2 0-.3 0-.5l-.9-2c-.2-.5-.4-.5-.6-.5h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.6-.6 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3Z" fill="currentColor"/>',
      phone: '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8Z" fill="currentColor"/>',
      truck: '<path d="M3 6h11v9H3zM14 9h4l3 3v3h-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="17.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
      pin: '<path d="M12 21s-7-6.1-7-11a7 7 0 1 1 14 0c0 4.9-7 11-7 11Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
      clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
      cash: '<rect x="3" y="6" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
      back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    }[name];
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + p + "</svg>";
  }

  // ---------- shared chrome ----------
  function renderChrome(biz) {
    var brand = document.getElementById("brand");
    document.getElementById("brand-name").textContent = biz.business_name || "Store";
    brand.setAttribute("href", "/" + biz.id);
    var call = document.getElementById("topbar-call");
    if (biz.phone) {
      call.hidden = false;
      call.setAttribute("href", telHref(biz.phone));
      call.innerHTML = icon("phone") + "<span>" + esc(biz.phone) + "</span>";
    }
    var year = new Date().getFullYear();
    footer.innerHTML =
      '<div class="wrap footer-inner">' +
        '<div class="footer-biz">' +
          "<strong>" + esc(biz.business_name) + "</strong>" +
          (biz.address ? "<div>" + esc(biz.address) + "</div>" : "") +
          (biz.phone ? '<div><a href="' + telHref(biz.phone) + '">' + esc(biz.phone) + "</a></div>" : "") +
        "</div>" +
        '<nav class="footer-links">' +
          '<a href="/' + biz.id + '">Products</a>' +
          '<a href="/' + biz.id + '/privacy">Privacy Policy</a>' +
          '<a href="/' + biz.id + '/terms">Terms &amp; Delivery</a>' +
          '<a href="/' + biz.id + '#contact">Contact</a>' +
        "</nav>" +
        '<div class="footer-copy">© ' + year + " " + esc(biz.business_name) + ". All rights reserved.</div>" +
      "</div>";
  }

  function contactCard(biz) {
    var rows = [];
    if (biz.phone) rows.push('<li>' + icon("phone") + '<div><span>Phone / WhatsApp</span><a href="' + telHref(biz.phone) + '">' + esc(biz.phone) + "</a></div></li>");
    if (biz.call_hours) rows.push("<li>" + icon("clock") + "<div><span>Call hours</span>" + esc(biz.call_hours) + "</div></li>");
    if (biz.address || biz.location) rows.push("<li>" + icon("pin") + "<div><span>Address</span>" + esc([biz.address, biz.location].filter(Boolean).join(", ")) + "</div></li>");
    if (biz.delivery_days) rows.push("<li>" + icon("truck") + "<div><span>Delivery</span>Island-wide within " + esc(deliveryText(biz.delivery_days)) + "</div></li>");
    rows.push("<li>" + icon("cash") + "<div><span>Payment</span>Cash on delivery</div></li>");
    return (
      '<section class="card contact" id="contact">' +
        "<h2>Contact " + esc(biz.business_name) + "</h2>" +
        '<ul class="contact-list">' + rows.join("") + "</ul>" +
        (biz.phone
          ? '<div class="btn-row">' +
              '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + waHref(biz.phone, "Hello " + biz.business_name + "!") + '">' + icon("wa") + "WhatsApp</a>" +
              '<a class="btn btn-outline" href="' + telHref(biz.phone) + '">' + icon("phone") + "Call</a>" +
            "</div>"
          : "") +
      "</section>"
    );
  }

  function productCard(biz, p) {
    return (
      '<a class="pcard" href="/' + biz.id + "/" + p.product_id + '">' +
        '<div class="pcard-img">' + (p.picture_url ? '<img loading="lazy" src="' + esc(p.picture_url) + '" alt="' + esc(p.name) + '">' : "🌿") + "</div>" +
        '<div class="pcard-body">' +
          '<div class="pcard-name">' + esc(p.name) + "</div>" +
          '<div class="pcard-price">' + money(p.price) + "</div>" +
        "</div>" +
      "</a>"
    );
  }

  function showError(title, msg) {
    sticky.hidden = true;
    setMeta(title, msg);
    app.innerHTML = '<div class="empty"><div class="empty-ic">🌿</div><h1>' + esc(title) + "</h1><p>" + esc(msg) + "</p></div>";
  }

  // ---------- pages ----------
  function pageProduct(biz, p, others) {
    var vars = { price: Number(p.price).toLocaleString("en-LK"), delivery_fee: Number(p.delivery_fee || 0).toLocaleString("en-LK") };
    var total = Number(p.price || 0) + Number(p.delivery_fee || 0);
    var orderMsg = "Hello! I would like to order:\n" + p.name + " (" + money(p.price) + ")\n\nName:\nAddress:\nPhone:";
    var wa = waHref(biz.phone, orderMsg);
    setMeta(p.name + " | " + biz.business_name, p.short_description || p.name);

    var sections = [];
    if (p.long_description) sections.push(["Product details", rich(p.long_description, vars)]);
    if (p.benefits) sections.push(["Benefits", rich(p.benefits)]);
    if (p.ingredients) sections.push(["Ingredients", rich(p.ingredients)]);
    if (p.how_to_use) sections.push(["How to use", rich(p.how_to_use)]);
    if (p.precautions) sections.push(["Precautions", rich(p.precautions)]);
    var faqs = Array.isArray(p.faqs) ? p.faqs : [];
    if (faqs.length) {
      sections.push(["FAQs", faqs.map(function (f) {
        var q = f.q || f.question || "", a = f.a || f.answer || "";
        return "<details><summary>" + esc(q) + "</summary>" + rich(a) + "</details>";
      }).join("")]);
    }

    var more = (others || []).filter(function (o) { return o.product_id !== p.product_id; }).slice(0, 4);

    app.innerHTML =
      '<a class="back" href="/' + biz.id + '">' + icon("back") + "All products</a>" +
      '<article class="product">' +
        '<div class="product-media">' +
          (p.picture_url ? '<img src="' + esc(p.picture_url) + '" alt="' + esc(p.name) + '">' : '<div class="noimg">🌿</div>') +
        "</div>" +
        '<div class="product-info">' +
          "<h1>" + esc(p.name) + "</h1>" +
          (p.short_description ? '<p class="lead">' + esc(p.short_description) + "</p>" : "") +
          '<div class="price-box">' +
            '<div class="price-main">' + money(p.price) + "</div>" +
            '<dl class="price-rows">' +
              (p.delivery_fee != null ? "<div><dt>Delivery fee</dt><dd>" + money(p.delivery_fee) + "</dd></div>" : "") +
              "<div class=\"total\"><dt>Total</dt><dd>" + money(total) + "</dd></div>" +
            "</dl>" +
            '<ul class="perks">' +
              (biz.delivery_days ? "<li>" + icon("truck") + "Delivery in " + esc(deliveryText(biz.delivery_days)) + "</li>" : "") +
              "<li>" + icon("cash") + "Cash on delivery</li>" +
            "</ul>" +
          "</div>" +
          (biz.phone
            ? '<div class="btn-row">' +
                '<a class="btn btn-wa btn-lg" target="_blank" rel="noopener" href="' + wa + '">' + icon("wa") + "Order on WhatsApp</a>" +
                '<a class="btn btn-outline btn-lg" href="' + telHref(biz.phone) + '">' + icon("phone") + "Call to order</a>" +
              "</div>"
            : "") +
        "</div>" +
      "</article>" +
      sections.map(function (s) { return '<section class="card prose"><h2>' + s[0] + "</h2>" + s[1] + "</section>"; }).join("") +
      contactCard(biz) +
      (more.length ? '<section class="more"><h2>You may also like</h2><div class="grid">' + more.map(function (o) { return productCard(biz, o); }).join("") + "</div></section>" : "");

    if (biz.phone) {
      sticky.hidden = false;
      sticky.innerHTML =
        '<div class="sticky-price"><span>' + esc(p.name) + "</span><strong>" + money(p.price) + "</strong></div>" +
        '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + wa + '">' + icon("wa") + "Order</a>";
    }
  }

  function pageStore(biz, products) {
    setMeta(biz.business_name, biz.about || ("Products from " + biz.business_name));
    sticky.hidden = true;
    app.innerHTML =
      '<section class="hero">' +
        "<h1>" + esc(biz.business_name) + "</h1>" +
        (biz.about ? "<p>" + esc(biz.about) + "</p>" : "") +
        '<div class="hero-chips">' +
          (biz.delivery_days ? "<span>" + icon("truck") + "Delivery in " + esc(deliveryText(biz.delivery_days)) + "</span>" : "") +
          "<span>" + icon("cash") + "Cash on delivery</span>" +
          (biz.call_hours ? "<span>" + icon("clock") + esc(biz.call_hours) + "</span>" : "") +
        "</div>" +
      "</section>" +
      '<div class="search"><input id="q" type="search" placeholder="Search products…" aria-label="Search products"></div>' +
      '<div class="grid" id="grid"></div>' +
      contactCard(biz);

    var grid = document.getElementById("grid");
    function draw(term) {
      var t = (term || "").toLowerCase().trim();
      var list = products.filter(function (p) {
        return !t || (p.name + " " + (p.short_description || "")).toLowerCase().indexOf(t) !== -1;
      });
      grid.innerHTML = list.length ? list.map(function (p) { return productCard(biz, p); }).join("") : '<p class="muted">No products found.</p>';
    }
    draw("");
    document.getElementById("q").addEventListener("input", function (e) { draw(e.target.value); });
    if (location.hash === "#contact") document.getElementById("contact").scrollIntoView();
  }

  function pagePrivacy(biz) {
    var n = esc(biz.business_name);
    var addr = esc([biz.address, biz.location].filter(Boolean).join(", "));
    var phone = biz.phone ? '<a href="' + telHref(biz.phone) + '">' + esc(biz.phone) + "</a>" : "";
    setMeta("Privacy Policy | " + biz.business_name, "How " + biz.business_name + " collects and uses your information.");
    sticky.hidden = true;
    app.innerHTML =
      '<article class="card prose legal">' +
        "<h1>Privacy Policy</h1>" +
        '<p class="muted">Last updated: ' + PRIVACY_UPDATED + "</p>" +
        "<p>This Privacy Policy explains how <strong>" + n + "</strong> (\"we\", \"us\", \"our\") collects, uses and protects your personal information when you visit this website, contact us, or submit your details through our advertisements and forms (including Facebook and Instagram lead forms and WhatsApp).</p>" +
        "<h2>1. Information we collect</h2>" +
        "<ul><li>Your name</li><li>Phone number / WhatsApp number</li><li>Delivery address and city</li><li>The products you are interested in or order</li><li>Messages you send us</li></ul>" +
        "<p>We do not collect payment card details on this website. Orders are paid by cash on delivery.</p>" +
        "<h2>2. How we use your information</h2>" +
        "<ul><li>To contact you about the product you enquired about</li><li>To confirm, process and deliver your order</li><li>To provide customer support and answer your questions</li><li>To inform you about offers, only if you have agreed to receive them</li></ul>" +
        "<h2>3. Sharing your information</h2>" +
        "<p>We do <strong>not</strong> sell or rent your personal information. We share it only with courier and delivery partners for the purpose of delivering your order, and with service providers that help us run our business (for example messaging and hosting services), or when required by law.</p>" +
        "<h2>4. Advertising</h2>" +
        "<p>We advertise on Meta platforms (Facebook, Instagram, WhatsApp). When you submit a lead form in one of our ads, Meta shares the information you entered with us. Meta's own use of data is described in Meta's Privacy Policy.</p>" +
        "<h2>5. Data retention &amp; security</h2>" +
        "<p>We keep your information only as long as needed to serve you and to meet legal or accounting requirements, and we take reasonable steps to protect it from unauthorised access.</p>" +
        "<h2>6. Your rights</h2>" +
        "<p>You may ask us at any time to access, correct or delete your personal information, or to stop contacting you. Just contact us using the details below and we will act on your request.</p>" +
        "<h2>7. Changes to this policy</h2>" +
        "<p>We may update this policy from time to time. The latest version will always be available on this page.</p>" +
        "<h2>8. Contact us</h2>" +
        "<p><strong>" + n + "</strong>" + (addr ? "<br>" + addr : "") + (phone ? "<br>Phone / WhatsApp: " + phone : "") + "</p>" +
      "</article>";
  }

  function pageTerms(biz) {
    var n = esc(biz.business_name);
    setMeta("Terms & Delivery | " + biz.business_name, "Ordering, delivery and return terms of " + biz.business_name + ".");
    sticky.hidden = true;
    app.innerHTML =
      '<article class="card prose legal">' +
        "<h1>Terms &amp; Delivery</h1>" +
        "<h2>Ordering</h2>" +
        "<p>You can order by WhatsApp, phone call, or by submitting your details through our ads. We will call or message you to confirm the order before dispatch.</p>" +
        "<h2>Prices</h2>" +
        "<p>All prices are in Sri Lankan Rupees. The delivery fee is shown separately on each product page.</p>" +
        "<h2>Delivery</h2>" +
        "<p>We deliver island-wide" + (biz.delivery_days ? " usually within <strong>" + esc(deliveryText(biz.delivery_days)) + "</strong>" : "") + " after the order is confirmed. Delivery times may vary in remote areas or during holidays.</p>" +
        "<h2>Payment</h2>" +
        "<p>Cash on delivery — pay when you receive the parcel.</p>" +
        "<h2>Returns</h2>" +
        "<p>If your item arrives damaged or incorrect, please contact us within 3 days of delivery with a photo and we will arrange a replacement.</p>" +
        "<h2>Health notice</h2>" +
        "<p>Our products are natural / herbal wellness products and are not a substitute for medical advice. Please read the precautions on each product, and consult a doctor if you are pregnant, breastfeeding, or have a medical condition.</p>" +
        "<h2>Contact</h2>" +
        "<p><strong>" + n + "</strong>" + (biz.phone ? '<br>Phone / WhatsApp: <a href="' + telHref(biz.phone) + '">' + esc(biz.phone) + "</a>" : "") + "</p>" +
      "</article>";
  }

  // ---------- router ----------
  function route() {
    var parts = location.pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean).map(decodeURIComponent);
    var customer = parts[0], sub = parts[1];

    if (!customer) {
      setMeta("Store", "");
      document.getElementById("brand-name").textContent = "Store";
      return showError("Welcome", "Please open the link you received to view a store or product.");
    }
    if (!UUID_RE.test(customer)) return showError("Page not found", "This link is not valid.");

    rpc("storefront_business", { p_customer: customer }).then(function (biz) {
      if (!biz) return showError("Store not found", "This store link is not valid.");
      renderChrome(biz);

      if (!sub) {
        return rpc("storefront_products", { p_customer: customer }).then(function (list) { pageStore(biz, list || []); });
      }
      if (sub === "privacy" || sub === "privacy-policy") return pagePrivacy(biz);
      if (sub === "terms") return pageTerms(biz);
      if (/^\d+$/.test(sub)) {
        return Promise.all([
          rpc("storefront_product", { p_customer: customer, p_product: Number(sub) }),
          rpc("storefront_products", { p_customer: customer }).catch(function () { return []; })
        ]).then(function (r) {
          if (!r[0]) return showError("Product not found", "This product is not available right now.");
          pageProduct(biz, r[0], r[1]);
          window.scrollTo(0, 0);
        });
      }
      showError("Page not found", "This page does not exist.");
    }).catch(function () {
      showError("Something went wrong", "Please check your internet connection and try again.");
    });
  }

  route();
})();
