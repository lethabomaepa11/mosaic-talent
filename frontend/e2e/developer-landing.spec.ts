import {expect,test} from "@playwright/test";
for(const width of [360,768,1280]){
 test(`landing explains the product and exposes signup at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:800});await page.goto("/");
  await expect(page.getByRole("heading",{name:"Practise the way real tech teams work."})).toBeVisible();
  const signup=page.getByRole("link",{name:"Create account",exact:true}).first();
  await expect(signup).toHaveAttribute("href","/signup");await expect(signup).toBeInViewport();
  await expect(page.getByText(/Connecting GitHub is optional/)).toBeVisible();
  for (const role of ["Business analysis", "Software development", "Quality assurance", "Explore your options"]) {
    await expect(page.getByRole("heading", { name: role, exact: true })).toBeVisible();
  }
  const teamImage = page.getByRole("img", { name: /Aspiring technology professionals/ });
  await expect(teamImage).toBeVisible();
  await expect.poll(() => teamImage.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(width===360){await signup.click();await expect(page).toHaveURL(/\/signup$/);await expect(page.getByRole("button",{name:"Create account",exact:true})).toBeVisible();}
 });
}
