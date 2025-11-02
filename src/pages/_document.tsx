import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta charSet="utf-8" />
        <link rel="icon" href="/favicon.ico" />
        <meta name="description" content="A modern Next.js starter template" />
      </Head>
      <body>
        {/* Theme init: apply saved theme synchronously before React hydration */}
        <script
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: `;(function(){try{var dark=localStorage.getItem('theme:dark')==='1';document.documentElement.dataset.theme=dark?'dark':'light';}catch(e){}})();`,
          }}
        />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
