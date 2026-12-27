# CodePen demo

Paste each file into the matching panel of a new pen:

| File | Panel |
|---|---|
| `index.html` | HTML |
| `style.css` | CSS |
| `script.js` | JS |

The JS imports the published package from jsDelivr
(`kaiten-scroller@0.2.0/+esm`), so no build step is needed.
If the import does not run from the JS panel, wrap the JS in
`<script type="module">…</script>` at the end of the HTML panel instead.

Suggested pen title: **kaiten-scroller — looping sushi lane 🍣**
Suggested tags: `carousel`, `marquee`, `scroll-snap`, `vanilla-js`
