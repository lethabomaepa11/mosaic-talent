import type { PropsWithChildren } from "react";

export default function PublicSiteLayout({ children }: PropsWithChildren) {
  return (
    <>
      <script
        async
        src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8398532988276096"
        crossOrigin="anonymous"
      />
      {children}
    </>
  );
}
