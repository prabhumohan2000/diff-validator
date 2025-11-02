import React from 'react';
import Head from 'next/head';
import { Card } from '../components/styled';
import { ModeTabs } from '../components/ModeTabs';
import { useEditors } from '../hooks/useEditors';
import { CompareView } from '../components/CompareView';
import { ValidateView } from '../components/ValidateView';

export default function Home() {
  const { mode, setMode, getCurrentState, validate, settings, setSettings } = useEditors();
  const [stateForMode, setStateForMode] = getCurrentState(mode);
  const isCompare = mode === 'json-compare' || mode === 'xml-compare' || mode === 'text-compare';

  return (
    <>
      <Head>
        <title>JSON Diff & Validate</title>
        <meta name="description" content="Compare and validate JSON data in your browser" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <Card>
        <ModeTabs mode={mode} setMode={setMode} />
        {isCompare ? (
          <CompareView mode={mode} state={stateForMode} setState={setStateForMode} onValidate={validate} settings={settings} setSettings={setSettings} />
        ) : (
          <ValidateView mode={mode} state={stateForMode} setState={setStateForMode} onValidate={validate} />
        )}
      </Card>
    </>
  );
}


