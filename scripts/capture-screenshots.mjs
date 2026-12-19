import { chromium } from '@playwright/test';
import fs from 'node:fs';
const base=process.env.BASE||'http://127.0.0.1:4173/Gridlock/';
fs.mkdirSync('public/screenshots',{recursive:true});
let browser;try{browser=await chromium.launch()}catch(e){console.log('BLOCKED: Chromium not available — run: npx playwright install --with-deps chromium');console.log(e.message);process.exit(0)}
const page=await browser.newPage({viewport:{width:1280,height:800}});
await page.goto(base);await page.screenshot({path:'public/screenshots/home.jpg',type:'jpeg',quality:85});
await page.getByRole('button',{name:/Try a demo game/}).click();await page.waitForTimeout(800);
await page.screenshot({path:'public/screenshots/demo-board.jpg',type:'jpeg',quality:85});
await page.getByRole('gridcell',{name:/grandpa/}).click().catch(()=>{});await page.waitForTimeout(400);
await page.screenshot({path:'public/screenshots/marking.jpg',type:'jpeg',quality:85});
await browser.close();console.log('screenshots captured to public/screenshots/');
