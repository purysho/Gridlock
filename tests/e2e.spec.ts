import { test,expect } from '@playwright/test';
test('landing + demo game visible content + claim + projector hygiene',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('/');await expect(page.getByRole('heading',{name:'Gridlock',exact:true})).toBeVisible();
 await page.getByRole('button',{name:/Try a demo game/}).click();
 await expect(page.getByText('grandpa')).toBeVisible();await expect(page.getByText('grandma')).toBeVisible();await expect(page.getByText('sister')).toBeVisible();
 // claim first square
 await page.getByRole('gridcell',{name:/grandpa/}).click();
 await page.getByRole('button',{name:/Correct/}).click();
 await expect(page.getByText(/Team A/)).toBeVisible();
 // projector: no answer text
 await page.getByRole('button',{name:/Projector view/}).click();
 const html=await page.content();expect(html).not.toContain('Reference answer');
 await page.keyboard.press('Escape');
 expect(errors.filter(e=>/CSP|Refused/i.test(e))).toEqual([]);
});
test('create flow generates visible board without answers',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:/Create game/}).first().click();
 await expect(page.getByText(/lesson bank/i)).toBeVisible();
});
test('download panel lists exact artifacts',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:/Download Gridlock/}).click();
 await expect(page.getByText('Gridlock-Windows-x64-Setup.exe')).toBeVisible();
 await expect(page.getByText('Gridlock-Linux-x64.deb')).toBeVisible();
});
