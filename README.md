# &lt;booking-form&gt;

A framework-agnostic, zero-dependency **booking / enquiry form** built as a
native [Web Component](https://developer.mozilla.org/en-US/docs/Web/API/Web_components).
Shadow-DOM encapsulated styles, works identically in plain HTML, React, Vue,
Angular, WordPress, or Shopify — no build step required.

![size](https://img.shields.io/badge/size-~4KB%20gzipped-brightgreen)
![license](https://img.shields.io/badge/license-MIT-blue)
![dependencies](https://img.shields.io/badge/dependencies-0-success)

## Why

Travel/service businesses usually either hand-roll a form from scratch every
time, or pull in a full form-builder SaaS for something this simple. This is
a single ~250-line, dependency-free file: drop in a `<booking-form>` tag,
get validation, submission handling, and a WhatsApp/email/webhook fallback
chain out of the box.

## Quick start

```html
<script src="booking-form.js"></script>

<booking-form
  heading="Book Your Trip"
  adapter="whatsapp"
  whatsapp-phone="919953223647"
  color="#580869"
  packages='["Package A","Package B","Package C"]'>
</booking-form>
```

That's it — no imports, no npm install, no JSX.

## Default fields

Name, Phone, Email (optional), Package (select), Preferred Travel Date,
Number of Travelers, Message (optional). Client-side validated (required
fields, 10-digit phone, email format, date can't be in the past).

## Submission adapters

| Adapter    | Attribute(s)                          | Behavior |
|------------|----------------------------------------|----------|
| `whatsapp` | `whatsapp-phone`                       | Opens `wa.me` with all field values formatted into the message |
| `mailto`   | `mailto-address`                       | Opens the user's email client, pre-filled subject + body |
| `webhook`  | `endpoint`                              | `fetch()` POSTs JSON to your own endpoint (Google Apps Script, Formspree, your own API) |

If a `webhook` submission fails (bad network, server down), the component
automatically falls back to the `whatsapp` adapter when `whatsapp-phone` is
also set — so a lead is never silently lost.

## Custom field schema

For full control, set the `.fields` property in JS instead of using
`packages`:

```js
document.querySelector("booking-form").fields = [
  { name: "name", label: "Full Name", type: "text", required: true },
  { name: "phone", label: "Phone", type: "tel", required: true, pattern: "[0-9]{10}" },
  { name: "tour", label: "Choose a Tour", type: "select", required: true,
    options: ["Kedarnath", "Badrinath", "Full Chardham"] },
  { name: "notes", label: "Notes", type: "textarea", required: false }
];
```

Supported `type` values: `text`, `tel`, `email`, `number`, `date`, `select`, `textarea`.

## Events

| Event        | `event.detail`          | Fires |
|--------------|--------------------------|-------|
| `bf:submit`  | `{ data, valid }`        | Every submit attempt, before the validation gate |
| `bf:success` | `{ data, result }`       | After the adapter resolves |
| `bf:error`   | `{ data, error }`        | If the adapter (e.g. `webhook`) throws/rejects |

```js
document.querySelector("booking-form")
  .addEventListener("bf:success", (e) => console.log("New lead:", e.detail.data));
```

## Using it inside React / Vue

Custom elements work natively — just render the tag:

```jsx
// React
<booking-form heading="Book Now" adapter="whatsapp" whatsapp-phone="919953223647" />
```

```vue
<!-- Vue -->
<booking-form heading="Book Now" adapter="whatsapp" whatsapp-phone="919953223647" />
```

(In React, pass hyphenated attributes as plain strings — React forwards
unrecognized attributes to the DOM element as-is.)

## Accessibility

Every field is a real `<label for>`-linked `<input>/<select>/<textarea>`,
inline error text is associated per field, and the submit button exposes a
clear disabled/loading state during submission.

## Contributing

Issues and PRs welcome. Keep it dependency-free and build-tool-free — that's
the whole point of this component.

## License

MIT — see [LICENSE](./LICENSE).
