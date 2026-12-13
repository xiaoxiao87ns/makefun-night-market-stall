// Flight triggers: a hand card arcs into the wok, COOK pops the bowl out,
// serving flies the dish to the guest and streams coins home to the HUD
// counter. Logic settles instantly in world.js; this is catch-up theatre
// that fx.js animates, so rapid clicks stack independent flyers.

import { INGREDIENTS, RECIPES } from './data.js';
import { cardView } from './world.js';

export function createFlight(R) {
  const S = R.state;
  const fx = R.fx;
  const moodFx = R.moodFx;

  // ---------------------------------------------------------- flight triggers
  // Layout anchors the shell should not have to know: the wok mouth, each
  // guest slot's head/chest, and the HUD coin counter.
  const WOK = { x: 372, y: 480 };
  const COIN_COUNTER = { x: 228, y: 28 };
  function guestSlot(i, boss) {
    const gw = boss ? 440 : 330;
    const gx = boss ? 723 - gw / 2 : 214 + i * (gw + 14);
    return { x: gx, y: 150, w: gw, h: 264, cx: gx + gw / 2 - (boss ? 78 : 34), headY: 246, chestY: 334 };
  }

  // A hand card clone arcs into the wok (ingredients) or over the guests
  // (specials). Logic already moved the real card; this is pure catch-up
  // theatre, so rapid clicks simply stack independent flyers.
  function flyCard(view, fromRect) {
    if (!view || !fromRect) return;
    S.chefActionAt = S.lastNow;
    const sx = fromRect.x + fromRect.w / 2;
    const sy = fromRect.y + fromRect.h / 2;
    if (view.special) {
      fx.fly({
        kind: 'card', view, w: fromRect.w, h: fromRect.h, sx, sy,
        tx: 640, ty: 286, lift: 210, dur: 0.52,
        onLand: () => { fx.burst('stars', 640, 286, '#fde68a'); fx.ring(640, 300, '#fde68a', 150); },
      });
    } else {
      fx.fly({
        kind: 'card', view, w: fromRect.w, h: fromRect.h, sx, sy,
        tx: WOK.x, ty: WOK.y, lift: 230, dur: 0.46,
        onLand: () => {
          S.wokSquashAt = S.lastNow;
          S.trauma = Math.min(1, S.trauma + 0.09);
          fx.burst('splash', WOK.x, WOK.y - 4, '#ffb347');
          fx.ring(WOK.x, WOK.y + 4, '#fde68a', 92);
        },
      });
    }
  }

  // COOK: the finished bowl pops up out of the wok in a steam ring.
  function cookFx(dish) {
    if (!dish) return;
    S.chefActionAt = S.lastNow;
    const recipe = dish.recipeId ? RECIPES.find((r) => r.id === dish.recipeId) : null;
    const icon = recipe && recipe.ingredients.length ? INGREDIENTS[recipe.ingredients[0]].icon : 'wok';
    fx.fly({
      kind: 'dish', icon, sx: WOK.x, sy: WOK.y - 6, tx: WOK.x, ty: WOK.y - 88,
      lift: 26, dur: 0.58,
      onLand: () => { fx.burst('steam', WOK.x, WOK.y - 70, '#ffe9c4'); fx.ring(WOK.x, WOK.y - 40, '#fde68a', 120); },
    });
  }

  // Serve: the bowl flies wok -> guest; on landing the guest reacts (heart
  // eyes / angry brows + mood badge), coins stream to the HUD counter and a
  // ribbon banner prints the accounting.
  function serveFx(info) {
    if (!info) return;
    S.chefActionAt = S.lastNow;
    const slot = guestSlot(info.guestIndex, info.boss);
    const recipe = info.recipeId ? RECIPES.find((r) => r.id === info.recipeId) : null;
    const icon = recipe && recipe.ingredients.length ? INGREDIENTS[recipe.ingredients[0]].icon : 'wok';
    fx.fly({
      kind: 'dish', icon, sx: WOK.x, sy: WOK.y - 30, tx: slot.cx, ty: slot.chestY,
      lift: 190, dur: 0.56,
      onLand: () => {
        S.trauma = Math.min(1, S.trauma + (info.match ? 0.22 : 0.12));
        if (info.match) {
          moodFx.push({ slot: info.guestIndex, kind: 'happy', until: S.lastNow + 1500 });
          fx.burst('hearts', slot.cx, slot.chestY - 46);
          fx.burst('stars', slot.cx, slot.headY - 10, '#fde68a');
          fx.ring(slot.cx, slot.chestY, '#86efac', 150);
          fx.badge(slot.cx - 86, slot.headY - 34, 'happy');
          fx.showBanner(
            info.isMess ? `SERVED THE MESS  +${info.coins}` : `SERVED!  +${info.coins} COINS`,
            `${info.dishName} · ${info.score} PTS -> ${info.guestName}${info.boss ? '' : ' · +1 REP'}`,
            'good',
          );
        } else {
          moodFx.push({ slot: info.guestIndex, kind: 'angry', until: S.lastNow + 1500 });
          fx.burst('puff', slot.cx, slot.headY, '#fca5a5');
          fx.badge(slot.cx - 86, slot.headY - 34, 'angry');
          fx.showBanner(
            info.stormed ? `${info.guestName.toUpperCase()} STORMED OFF!` : 'NOT THEIR CRAVING',
            `+${info.coins} coins · patience -2${info.stormed ? ' · reputation lost' : ''}`,
            'bad',
          );
        }
        // coins stream home to the counter, staggered, each landing pulses it
        const n = Math.max(3, Math.min(9, Math.round(info.coins / 14)));
        for (let i = 0; i < n; i += 1) {
          fx.fly({
            kind: 'coin', sx: slot.cx + (i - n / 2) * 14, sy: slot.chestY - 16,
            tx: COIN_COUNTER.x, ty: COIN_COUNTER.y,
            lift: 26 + i * 9, bend: -70, dur: 0.62, delay: 0.08 + i * 0.07,
            onLand: () => { S.coinPulseAt = S.lastNow; fx.burst('spark', COIN_COUNTER.x, COIN_COUNTER.y, '#fde68a'); },
          });
        }
      },
    });
  }

  function stormFx(info) {
    if (!info) return;
    const slot = guestSlot(info.guestIndex, false);
    fx.burst('puff', slot.cx, slot.headY, '#fca5a5');
    fx.badge(slot.cx - 86, slot.headY - 34, 'angry');
    fx.showBanner(`${info.guestName.toUpperCase()} STORMED OFF!`, 'patience ran out · reputation lost', 'bad');
  }

  // Screenshot staging: frozen mid-flight flyers so the cover shot shows the
  // card flight and the serve moment, not just their endpoints.
  function stageFx(spec) {
    if (!spec) return;
    if (spec.card) {
      const view = cardView({ uid: 424242, defId: spec.card.defId, upgraded: false });
      fx.fly({
        kind: 'card', view, w: 150, h: 176,
        sx: spec.card.sx, sy: spec.card.sy, tx: WOK.x, ty: WOK.y,
        lift: 95, bend: -220, dur: 0.46, t: spec.card.t, frozen: true,
      });
    }
    if (spec.dish) {
      const slot = guestSlot(spec.dish.guestIndex || 0, false);
      fx.fly({
        kind: 'dish', icon: spec.dish.icon, sx: WOK.x, sy: WOK.y - 30,
        tx: slot.cx, ty: slot.chestY, lift: 190, dur: 0.56, t: spec.dish.t, frozen: true,
      });
      fx.burst('hearts', slot.cx, slot.chestY - 46);
      fx.badge(slot.cx - 92, slot.headY - 40, 'happy', true);
      const n = spec.coins || 6;
      for (let i = 0; i < n; i += 1) {
        fx.fly({
          kind: 'coin', sx: slot.cx + (i - n / 2) * 14, sy: slot.chestY - 16,
          tx: COIN_COUNTER.x, ty: COIN_COUNTER.y, lift: 26 + i * 9, bend: -70,
          dur: 0.62, t: 0.06 + i * 0.065, frozen: true, // staged coins stay mid-flight, never pile on the HUD counter
        });
      }
    }
    if (spec.splash) fx.burst('splash', WOK.x, WOK.y - 4, '#ffb347');
  }

  return { flyCard, cookFx, serveFx, stormFx, stageFx };
}
