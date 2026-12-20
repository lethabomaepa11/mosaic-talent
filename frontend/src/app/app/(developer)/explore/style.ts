import { createStyles } from "antd-style";

export const useStyles = createStyles(({ token, css }) => ({
  page: css`display:grid;gap:${token.marginMD}px;min-width:0;`,
  views: css`
    min-width: 0;
    .ant-tabs-content-holder, .ant-tabs-tabpane { min-width: 0; }
    @media (max-width: 480px) {
      .ant-tabs-tab + .ant-tabs-tab { margin-inline-start: ${token.marginMD}px; }
    }
  `,
  swipe: css`
    min-width: 0;
    width: min(100%, 620px);
    display: grid;
    gap: ${token.marginSM}px;
    margin-inline: auto;
    overflow: hidden;
  `,
  swipeCard: css`touch-action: pan-y; min-width: 0;`,
  swipeActions: css`
    display: flex; flex-wrap: wrap; gap: ${token.marginSM}px;
    > * { flex: 1 1 0; min-width: max-content; }
  `,
  filters: css`
    display:grid;grid-template-columns:minmax(0,1fr) 210px 220px;gap:${token.marginSM}px;
    >*{min-width:0;}.ant-select{width:100%;}
    @media(max-width:1100px){grid-template-columns:repeat(2,minmax(0,1fr));>*:first-child{grid-column:1/-1;}}
    @media(max-width:480px){grid-template-columns:1fr;}
  `,
}));
