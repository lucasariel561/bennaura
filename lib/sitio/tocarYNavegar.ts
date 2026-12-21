// En celular (sin hover) primero se ve la animación y después navega.
// En compu, o si la persona pidió menos movimiento, navega en el acto.
export function tocarYNavegar(
  el: HTMLElement,
  href: string,
  router: { push(h: string): void },
  ms = 1000,
): void {
  const conHover = window.matchMedia("(hover: hover)").matches;
  const menosMovimiento = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (conHover || menosMovimiento) {
    router.push(href);
    return;
  }

  el.classList.add("on");
  window.setTimeout(() => router.push(href), ms);
}
