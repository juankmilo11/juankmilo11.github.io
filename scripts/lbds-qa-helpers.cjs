async function openNavigation(p){if(await p.locator('#nav-orb').getAttribute('aria-expanded')==='false'){if(await p.evaluate(()=>navigator.maxTouchPoints>0))await p.locator('#nav-orb').tap();else{const r=await p.locator('#nav-orb').boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);}await p.waitForFunction(()=>document.querySelector('#nav-dock').classList.contains('nav-open'));}await p.locator('.game-hud').waitFor({state:'visible'});}
async function navClick(p,selector){await openNavigation(p);await p.locator(selector).click();}
module.exports={openNavigation,navClick};
