import { createStyles } from "antd-style";

export const useStyles = createStyles(({ token, css }) => ({
  skipLink: css`position:fixed;top:${token.marginXS}px;left:${token.marginMD}px;z-index:10000;padding:${token.paddingSM}px ${token.paddingMD}px;background:${token.colorBgContainer};color:${token.colorText};border:2px solid ${token.colorPrimary};border-radius:${token.borderRadius}px;transform:translateY(-200%);&:focus{transform:none;}`,
  page: css`background:${token.colorBgContainer};color:${token.colorText};min-height:100vh;`,
  resolvingState: css`min-height:100vh;display:grid;place-items:center;`,
  header: css`border-bottom:1px solid ${token.colorBorderSecondary};`,
  nav: css`max-width:1200px;margin:auto;padding:${token.paddingMD}px ${token.paddingLG}px;display:flex;align-items:center;justify-content:space-between;gap:${token.marginMD}px;@media(max-width:480px){padding:${token.paddingMD}px;}`,
  navLinks: css`display:flex;align-items:center;gap:${token.marginLG}px;font-size:${token.fontSizeSM}px;a:hover{text-decoration:underline;}@media(max-width:600px){>a:first-child{display:none;}}`,
  main: css`max-width:1200px;margin:auto;padding:0 ${token.paddingLG}px;@media(max-width:480px){padding:0 ${token.paddingMD}px;}`,
  hero: css`
    display:grid;grid-template-columns:minmax(0,1fr);align-items:center;gap:${token.marginXL}px;padding:${token.paddingXL}px 0;
    @media(min-width:768px){grid-template-columns:minmax(0,1fr) minmax(0,1fr);padding:${token.paddingXL*2}px 0;gap:${token.marginXL*2}px;}
  `,
  heroCopy: css`
    min-width:0;h1{font-family:var(--font-syne),${token.fontFamily};font-size:clamp(32px,4.3vw,58px);font-weight:700;line-height:1.12;letter-spacing:-.04em;margin:0 0 ${token.marginMD}px;overflow-wrap:break-word;}
  `,
  heroImage: css`
    margin:0;min-width:0;overflow:hidden;border-radius:${token.borderRadiusLG}px;background:${token.colorFillTertiary};
    img{display:block;width:100%;height:auto;aspect-ratio:4 / 3;object-fit:cover;}
  `,
  lead: css`font-size:${token.fontSizeLG}px;color:${token.colorTextSecondary};line-height:1.65;margin:0;max-width:660px;`,
  actions: css`display:flex;align-items:center;flex-wrap:wrap;gap:${token.marginLG}px;margin:${token.marginLG}px 0 ${token.marginMD}px;>a:last-child{text-decoration:underline;text-underline-offset:3px;font-size:${token.fontSizeSM}px;}.ant-btn{min-width:150px;}@media(max-width:360px){gap:${token.marginMD}px;}`,
  note: css`color:${token.colorTextSecondary};font-size:${token.fontSizeSM}px;line-height:1.6;margin:0;`,
  section: css`padding:${token.paddingXL*1.5}px 0;border-top:1px solid ${token.colorBorderSecondary};`,
  sectionIntro: css`margin-bottom:${token.marginXL}px;h2{font-family:var(--font-syne),${token.fontFamily};font-size:clamp(24px,3vw,36px);line-height:1.2;font-weight:650;letter-spacing:-.025em;margin:0 0 ${token.marginXS}px;}p{max-width:650px;margin:0;color:${token.colorTextSecondary};line-height:1.65;}`,
  roleGrid: css`display:grid;grid-template-columns:minmax(0,1fr);gap:${token.marginMD}px;@media(min-width:600px){grid-template-columns:repeat(2,minmax(0,1fr));}@media(min-width:1050px){grid-template-columns:repeat(4,minmax(0,1fr));}`,
  roleCard: css`display:flex;flex-direction:column;gap:${token.marginXS}px;padding:${token.paddingLG}px;border:1px solid ${token.colorBorderSecondary};border-radius:${token.borderRadiusLG}px;background:${token.colorBgContainer};min-width:0;h3{font-size:${token.fontSizeLG}px;font-weight:600;line-height:1.4;margin:0;}p{margin:0;color:${token.colorTextSecondary};line-height:1.65;font-size:${token.fontSizeSM}px;}`,
  roleIcon: css`width:48px;height:48px;display:grid;place-items:center;background:${token.colorPrimaryBg};color:${token.colorPrimaryText};border-radius:${token.borderRadiusLG}px;margin-bottom:${token.marginSM}px;`,
  steps: css`display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${token.marginXL}px;margin:0;padding:0;list-style:none;li{display:flex;gap:${token.marginMD}px;align-items:flex-start;min-width:0;}h3{font-size:${token.fontSizeLG}px;font-weight:600;margin:0 0 ${token.marginXS}px;}p{font-size:${token.fontSizeSM}px;color:${token.colorTextSecondary};line-height:1.65;margin:0;}@media(max-width:767px){grid-template-columns:1fr;gap:${token.marginLG}px;}`,
  stepIcon: css`flex:none;display:grid;place-items:center;width:44px;height:44px;background:${token.colorFillTertiary};border:1px solid ${token.colorBorderSecondary};border-radius:${token.borderRadiusLG}px;color:${token.colorText};`,
  join: css`padding:${token.paddingXL}px;margin:${token.marginMD}px 0 ${token.marginXL}px;border:1px solid ${token.colorBorderSecondary};border-radius:${token.borderRadiusLG}px;background:${token.colorBgLayout};display:flex;justify-content:space-between;align-items:center;gap:${token.marginLG}px;h2{font-size:${token.fontSizeHeading3}px;margin:0 0 ${token.marginXS}px;font-weight:600;}p{margin:0;color:${token.colorTextSecondary};line-height:1.6;}@media(max-width:600px){padding:${token.paddingLG}px;flex-direction:column;align-items:flex-start;}`,
  footer: css`max-width:1200px;margin:auto;border-top:1px solid ${token.colorBorderSecondary};padding:${token.paddingLG}px;display:flex;align-items:center;gap:${token.marginLG}px;flex-wrap:wrap;font-size:${token.fontSizeSM}px;color:${token.colorTextSecondary};span{margin-right:auto;}@media(max-width:480px){padding:${token.paddingMD}px;gap:${token.marginMD}px;}`,
}));
