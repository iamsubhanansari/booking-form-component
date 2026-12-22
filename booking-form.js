/*!
 * <booking-form> v1.0.0
 * A framework-agnostic, zero-dependency travel/booking enquiry form,
 * built as a native Web Component (Shadow DOM encapsulated styles,
 * works the same in plain HTML, React, Vue, Angular, WordPress...).
 *
 * Repo:    https://github.com/<your-username>/booking-form-component
 * License: MIT
 */
(function () {
  "use strict";

  var DEFAULT_FIELDS = [
    { name: "name", label: "Full Name", type: "text", required: true, placeholder: "Your name" },
    { name: "phone", label: "Phone Number", type: "tel", required: true, placeholder: "10-digit mobile number", pattern: "[0-9]{10}" },
    { name: "email", label: "Email (optional)", type: "email", required: false, placeholder: "you@example.com" },
    { name: "package", label: "Package", type: "select", required: true, options: [] },
    { name: "travelDate", label: "Preferred Travel Date", type: "date", required: false },
    { name: "travelers", label: "Number of Travelers", type: "number", required: false, min: 1, value: 1 },
    { name: "message", label: "Message (optional)", type: "textarea", required: false, placeholder: "Anything else we should know?" }
  ];

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fieldHtml(f) {
    var id = "bf-" + f.name;
    var req = f.required ? "required" : "";
    var reqMark = f.required ? '<span class="req">*</span>' : "";
    var control = "";

    if (f.type === "select") {
      var opts = (f.options || [])
        .map(function (o) {
          var val = typeof o === "string" ? o : o.value;
          var label = typeof o === "string" ? o : o.label;
          return '<option value="' + escapeHtml(val) + '">' + escapeHtml(label) + "</option>";
        })
        .join("");
      control =
        '<select id="' + id + '" name="' + f.name + '" ' + req + ">" +
        '<option value="" disabled selected>Choose an option</option>' +
        opts +
        "</select>";
    } else if (f.type === "textarea") {
      control = '<textarea id="' + id + '" name="' + f.name + '" rows="3" placeholder="' +
        escapeHtml(f.placeholder || "") + '" ' + req + "></textarea>";
    } else {
      control =
        '<input id="' + id + '" name="' + f.name + '" type="' + f.type + '" ' +
        (f.placeholder ? 'placeholder="' + escapeHtml(f.placeholder) + '" ' : "") +
        (f.pattern ? 'pattern="' + f.pattern + '" ' : "") +
        (f.min !== undefined ? 'min="' + f.min + '" ' : "") +
        (f.value !== undefined ? 'value="' + f.value + '" ' : "") +
        (f.type === "date" ? 'min="' + new Date().toISOString().slice(0, 10) + '" ' : "") +
        req + ">";
    }

    return (
      '<label class="bf-field" for="' + id + '">' +
      "<span>" + escapeHtml(f.label) + reqMark + "</span>" +
      control +
      '<small class="bf-error" data-err-for="' + f.name + '"></small>' +
      "</label>"
    );
  }

  var TEMPLATE_CSS = function (color) {
    return [
      ":host{display:block;font-family:-apple-system,Segoe UI,Roboto,Inter,sans-serif;color:#222}",
      "*{box-sizing:border-box}",
      "form{display:flex;flex-direction:column;gap:14px;background:#fff;border:1px solid #eee;",
      "border-radius:16px;padding:22px;box-shadow:0 8px 24px rgba(0,0,0,.06)}",
      "h3{margin:0 0 4px;font-size:18px;color:" + color + "}",
      ".bf-field{display:flex;flex-direction:column;gap:6px;font-size:13px}",
      ".bf-field span{font-weight:600;color:#333}",
      ".req{color:#d33;margin-left:2px}",
      "input,select,textarea{font:inherit;padding:10px 12px;border:1px solid #ddd;border-radius:10px;",
      "background:#fafafa;transition:border-color .15s}",
      "input:focus,select:focus,textarea:focus{outline:none;border-color:" + color + ";background:#fff}",
      "textarea{resize:vertical}",
      ".bf-error{color:#d33;min-height:14px;font-size:11px}",
      "button[type=submit]{margin-top:6px;background:" + color + ";color:#fff;border:none;",
      "border-radius:30px;padding:12px 20px;font-size:14px;font-weight:600;cursor:pointer;",
      "transition:transform .15s,opacity .15s}",
      "button[type=submit]:hover{transform:translateY(-2px)}",
      "button[type=submit]:disabled{opacity:.6;cursor:wait;transform:none}",
      ".bf-status{font-size:13px;border-radius:10px;padding:10px 12px;display:none}",
      ".bf-status.bf-show{display:block}",
      ".bf-status.ok{background:#e8f8ee;color:#1e7e34}",
      ".bf-status.fail{background:#fdeceb;color:#b3261e}",
      "@media (max-width:480px){form{padding:16px}}"
    ].join("");
  };

  function buildMessage(data, fields) {
    return fields
      .filter(function (f) { return data[f.name]; })
      .map(function (f) { return f.label.replace(" (optional)", "") + ": " + data[f.name]; })
      .join("\n");
  }

  var Adapters = {
    whatsapp: function (data, fields, cfg) {
      var text = "New booking enquiry:\n\n" + buildMessage(data, fields);
      var url = "https://wa.me/" + encodeURIComponent(cfg.whatsappPhone) + "?text=" + encodeURIComponent(text);
      window.open(url, "_blank", "noopener");
      return Promise.resolve({ ok: true, via: "whatsapp" });
    },
    mailto: function (data, fields, cfg) {
      var subject = encodeURIComponent("New booking enquiry — " + (data.package || ""));
      var body = encodeURIComponent(buildMessage(data, fields));
      window.location.href = "mailto:" + cfg.mailtoAddress + "?subject=" + subject + "&body=" + body;
      return Promise.resolve({ ok: true, via: "mailto" });
    },
    webhook: function (data, fields, cfg) {
      return fetch(cfg.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) throw new Error("Request failed: " + res.status);
        return { ok: true, via: "webhook" };
      });
    }
  };

  function BookingFormElement() {
    return Reflect.construct(HTMLElement, [], BookingFormElement);
  }
  Object.setPrototypeOf(BookingFormElement.prototype, HTMLElement.prototype);
  Object.setPrototypeOf(BookingFormElement, HTMLElement);

  BookingFormElement.prototype.connectedCallback = function () {
    var self = this;
    var color = this.getAttribute("color") || "#580869";
    var heading = this.getAttribute("heading") || "Book Your Trip";
    var submitLabel = this.getAttribute("submit-label") || "Send Enquiry";
    var adapter = this.getAttribute("adapter") || "whatsapp";
    var whatsappPhone = this.getAttribute("whatsapp-phone") || "";
    var mailtoAddress = this.getAttribute("mailto-address") || "";
    var endpoint = this.getAttribute("endpoint") || "";
    var packagesAttr = this.getAttribute("packages");

    var fields = this._fields || DEFAULT_FIELDS.map(function (f) { return Object.assign({}, f); });
    if (packagesAttr) {
      try {
        var pkgs = JSON.parse(packagesAttr);
        var pkgField = fields.filter(function (f) { return f.name === "package"; })[0];
        if (pkgField) pkgField.options = pkgs;
      } catch (e) { /* ignore malformed JSON, keep defaults */ }
    }

    var shadow = this.shadowRoot || this.attachShadow({ mode: "open" });
    shadow.innerHTML =
      "<style>" + TEMPLATE_CSS(color) + "</style>" +
      "<form novalidate>" +
      "<h3>" + escapeHtml(heading) + "</h3>" +
      fields.map(fieldHtml).join("") +
      '<div class="bf-status" data-status></div>' +
      '<button type="submit">' + escapeHtml(submitLabel) + "</button>" +
      "</form>";

    var form = shadow.querySelector("form");
    var statusEl = shadow.querySelector("[data-status]");
    var submitBtn = shadow.querySelector("button[type=submit]");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      shadow.querySelectorAll(".bf-error").forEach(function (el) { el.textContent = ""; });
      statusEl.className = "bf-status";

      var data = {};
      var valid = true;
      fields.forEach(function (f) {
        var el = shadow.getElementById("bf-" + f.name);
        var val = el.value.trim();
        data[f.name] = val;
        if (f.required && !val) {
          valid = false;
          shadow.querySelector('[data-err-for="' + f.name + '"]').textContent = f.label.replace(" (optional)", "") + " is required.";
        } else if (f.name === "phone" && val && !/^[0-9]{10}$/.test(val)) {
          valid = false;
          shadow.querySelector('[data-err-for="' + f.name + '"]').textContent = "Enter a valid 10-digit phone number.";
        } else if (f.name === "email" && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
          valid = false;
          shadow.querySelector('[data-err-for="' + f.name + '"]').textContent = "Enter a valid email address.";
        }
      });

      self.dispatchEvent(new CustomEvent("bf:submit", { detail: { data: data, valid: valid } }));
      if (!valid) return;

      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";

      var fn = Adapters[adapter];
      if (!fn) {
        statusEl.textContent = 'Unknown adapter "' + adapter + '". Use "whatsapp", "mailto" or "webhook".';
        statusEl.className = "bf-status fail bf-show";
        submitBtn.disabled = false;
        submitBtn.textContent = submitLabel;
        return;
      }

      fn(data, fields, { whatsappPhone: whatsappPhone, mailtoAddress: mailtoAddress, endpoint: endpoint })
        .then(function (result) {
          statusEl.textContent = "Thanks! We'll get back to you shortly.";
          statusEl.className = "bf-status ok bf-show";
          self.dispatchEvent(new CustomEvent("bf:success", { detail: { data: data, result: result } }));
          form.reset();
        })
        .catch(function (err) {
          statusEl.textContent = "Something went wrong — please try WhatsApp instead.";
          statusEl.className = "bf-status fail bf-show";
          self.dispatchEvent(new CustomEvent("bf:error", { detail: { data: data, error: err } }));
          if (whatsappPhone) Adapters.whatsapp(data, fields, { whatsappPhone: whatsappPhone });
        })
        .then(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = submitLabel;
        });
    });
  };

  // Allow full custom field schemas before upgrade: el.fields = [...]
  Object.defineProperty(BookingFormElement.prototype, "fields", {
    set: function (val) { this._fields = val; if (this.isConnected) { this.shadowRoot.innerHTML = ""; this.connectedCallback(); } },
    get: function () { return this._fields || DEFAULT_FIELDS; }
  });

  if (!customElements.get("booking-form")) {
    customElements.define("booking-form", BookingFormElement);
  }

  window.BookingForm = { DEFAULT_FIELDS: DEFAULT_FIELDS, Adapters: Adapters };
})();
