import {render,screen} from "@testing-library/react";
import {describe,it,expect,vi} from "vitest";
import {MobileDeveloperNav} from "../MobileDeveloperNav";
vi.mock("next/navigation",()=>({usePathname:()=>"/app/ideator"}));
describe("Mobile navigation",()=>{
 it("exposes the four primary destinations and marks the active page",()=>{
  render(<MobileDeveloperNav/>);
  for(const [name,href] of [["Home","/app"],["Explore","/app/explore"],["Projects","/app/work"],["Profile","/app/profile"]]) expect(screen.getByRole("link",{name,hidden:true})).toHaveAttribute("href",href);
  expect(screen.getByRole("link",{name:"Explore",hidden:true})).toHaveAttribute("aria-current","page");
 });
});
