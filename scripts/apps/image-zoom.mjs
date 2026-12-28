/** A click on a picture shows it large; on small screens the thumbnails are hard to make out. */
export class ImageZoom {
  /** Bind once to a window; the parts inside may be redrawn. Pictures on buttons keep their button's job. */
  static bind(root) {
    root.addEventListener("click", event => {
      if (event.target.closest("button, a, input, select")) return;
      // The banner's picture lies partly under its title.
      const img = event.target.closest("img")
        ?? event.target.closest("[data-has-image]")?.querySelector(":scope > img");
      const src = img?.getAttribute("src");
      if (!src) return;
      const title = img.closest("figure, article")?.querySelector("strong, h4")?.textContent
        ?? root.querySelector("h2")?.textContent ?? "";
      new foundry.applications.apps.ImagePopout({ src, window: { title } }).render({ force: true });
    });
  }
}
