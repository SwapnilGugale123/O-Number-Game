// The scenery behind every screen: sky, the look's picture, the road, and his car.
import { LOOK, type Look } from '../data/theme';
import { SCENERY } from './art';
import { buzz, sfx } from './audio';
import { carSvg, el, svg } from './dom';

/** Layout numbers shared by the screens (from the design's layout code). */
export interface Metrics {
  W: number;
  H: number;
  land: boolean;
  /** Scale for larger screens, 1 to 1.3. */
  u: number;
  /** Round button size. */
  bs: number;
  barY: number;
  /** Top of the space under the bar. */
  y0: number;
  roadH: number;
  pad: number;
}

export function metrics(W: number, H: number): Metrics {
  const land = W > H * 1.02;
  const u = Math.max(1, Math.min(1.3, Math.min(W, H) / 480));
  const bs = Math.round(50 * u);
  const barY = land ? 16 : 18;
  return { W, H, land, u, bs, barY, y0: barY + bs, roadH: land ? 84 : Math.round(Math.max(56, Math.min(84, H * 0.1))), pad: Math.round(12 * u) };
}

export class Scenery {
  readonly el: HTMLElement;
  private pic: SVGSVGElement;
  private road: HTMLElement;
  car: HTMLButtonElement | null = null;
  private carInner: HTMLElement | null = null;
  private carKey = '';

  constructor(root: HTMLElement, look: Look, private withCar: string | null) {
    root.style.background = LOOK[look].sky;
    this.el = el('div', { style: 'position:absolute;inset:0;pointer-events:none' });
    this.pic = svg(SCENERY[look]);
    this.road = el('div', { style: `position:absolute;left:0;right:0;bottom:0;background:${LOOK[look].road}` },
      el('div', { style: 'position:absolute;left:0;right:0;top:50%;height:5px;margin-top:-2px;background:repeating-linear-gradient(90deg,#fff 0 34px,transparent 34px 62px)' }));
    this.el.append(this.pic, this.road);
    if (withCar) this.makeCar(withCar);
  }

  private makeCar(key: string): void {
    this.carKey = key;
    this.car = el('button', { type: 'button', 'aria-label': 'Honk the car', style: 'position:absolute;z-index:2;border:0;padding:0;background:none;pointer-events:auto' });
    this.carInner = el('div', { style: 'width:100%;height:100%' });
    this.carInner.append(carSvg(key, 'width:100%;height:100%'));
    this.car.append(this.carInner);
    this.car.addEventListener('click', () => this.honk());
    this.el.append(this.car);
  }

  /** Taps his car: it honks, bounces and flashes its headlights. */
  honk(): void {
    if (!this.carInner) return;
    sfx.horn(); buzz(10);
    this.restart(this.carInner, 'honk');
    const flash = el('div', { class: 'flash', style: 'position:absolute;right:2%;top:46%;width:22%;height:34%;border-radius:50%;background:radial-gradient(#FFF7C8,rgba(255,247,200,0))' });
    this.car?.append(flash);
    setTimeout(() => flash.remove(), 650);
  }

  /** His car zooms across the top of the road. With flames on a long streak. */
  dash(flames: boolean, W: number): void {
    if (!this.carInner || !this.car) return;
    this.carInner.replaceChildren(carSvg(this.carKey, 'width:100%;height:100%', { spin: true, flames }));
    this.carInner.style.setProperty('--w', W + 'px');
    this.restart(this.carInner, 'dash');
    setTimeout(() => { this.carInner?.replaceChildren(carSvg(this.carKey, 'width:100%;height:100%')); }, 1750);
  }

  private restart(e: HTMLElement, cls: string): void {
    e.classList.remove(cls);
    void e.offsetWidth;
    e.classList.add(cls);
  }

  /** Places the road and the car. car = [x, y, width] or null to hide it. */
  layout(m: Metrics, car: [number, number, number] | null): void {
    this.pic.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%');
    this.road.style.height = m.roadH + 'px';
    if (this.car) {
      if (!car || car[2] < 70) this.car.style.display = 'none';
      else this.car.style.cssText += `;display:block;left:${car[0]}px;top:${car[1]}px;width:${car[2]}px;height:${car[2] * 0.47}px`;
    }
  }

  get hasCar(): boolean { return !!this.withCar; }
}
