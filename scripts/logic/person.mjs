/** Pure rules for a member of the house: own data beats the Campaign Builder, the copy is the fallback. */
export class Person {
  /** @param {{name: string, img: string}|null} live Current data of the linked entry, if it can be read. */
  static shown(person, live = null) {
    return {
      name: person.name || live?.name || person.refName,
      description: person.description,
      img: person.img || (live ? live.img : person.refImg)
    };
  }

  /**
   * Settle a change of the link between two saves. A new link clears the own name and picture, so the
   * entry shows; removing the link keeps what was shown. Mutates and returns `next`.
   */
  static relink(before, next, live) {
    const changed = (before?.ref ?? "") !== next.ref;
    if (changed && next.ref) {
      next.name = "";
      next.img = "";
      next.refName = "";
      next.refImg = "";
    }
    if (changed && !next.ref && before?.ref) {
      next.name ||= before.refName;
      next.img ||= before.refImg;
      next.refName = "";
      next.refImg = "";
    }
    if (next.ref && live) {
      next.refName = live.name;
      next.refImg = live.img;
    }
    return next;
  }
}
