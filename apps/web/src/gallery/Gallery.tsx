import type { ReactNode } from 'react';
import * as old from 'react95';
import { Button } from '../ui/Button';
import { Frame } from '../ui/Frame';
import { GroupBox } from '../ui/GroupBox';
import { Hourglass } from '../ui/Hourglass';
import { ProgressBar } from '../ui/ProgressBar';
import { Separator } from '../ui/Separator';
import { TextInput } from '../ui/TextInput';

/** One example, rendered with react95 on the left and ui/ on the right. */
function Compare({
  name,
  before,
  after,
}: {
  name: string;
  before: ReactNode;
  after: ReactNode;
}) {
  return (
    <section style={{ display: 'contents' }}>
      <h2 style={{ fontWeight: 'bold', alignSelf: 'center' }}>{name}</h2>
      <div>{before}</div>
      <div>{after}</div>
    </section>
  );
}

const row = { display: 'flex', gap: 8, alignItems: 'center' } as const;

/**
 * Dev-only page comparing the new Win95 components with the react95 ones
 * they replace, while both exist. Open /gallery.html on the dev server.
 */
export function Gallery() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '140px 1fr 1fr',
        gap: '16px 24px',
        padding: 16,
        background: 'var(--c-material)',
        minHeight: '100vh',
        boxSizing: 'border-box',
      }}
    >
      <span />
      <b>react95</b>
      <b>ui/</b>
      <Compare
        name="Button"
        before={
          <div style={row}>
            <old.Button>Cancel</old.Button>
            <old.Button primary>OK</old.Button>
            <old.Button size="sm">Small</old.Button>
            <old.Button size="sm" square>
              ×
            </old.Button>
            <old.Button active>Active</old.Button>
            <old.Button disabled>Disabled</old.Button>
          </div>
        }
        after={
          <div style={row}>
            <Button>Cancel</Button>
            <Button primary>OK</Button>
            <Button size="sm">Small</Button>
            <Button size="sm" square>
              ×
            </Button>
            <Button active>Active</Button>
            <Button disabled>Disabled</Button>
          </div>
        }
      />
      <Compare
        name="Frame"
        before={
          <div style={row}>
            <old.Frame style={{ padding: 8 }}>window</old.Frame>
            <old.Frame variant="well" style={{ padding: 8 }}>
              well
            </old.Frame>
            <old.Frame variant="field" style={{ padding: 8 }}>
              field
            </old.Frame>
          </div>
        }
        after={
          <div style={row}>
            <Frame style={{ padding: 8 }}>window</Frame>
            <Frame variant="well" style={{ padding: 8 }}>
              well
            </Frame>
            <Frame variant="field" style={{ padding: 8 }}>
              field
            </Frame>
          </div>
        }
      />
      <Compare
        name="GroupBox"
        before={<old.GroupBox label="Readings">Content</old.GroupBox>}
        after={<GroupBox label="Readings">Content</GroupBox>}
      />
      <Compare
        name="TextInput"
        before={
          <div style={row}>
            <old.TextInput defaultValue="gardener@example.com" />
            <old.TextInput defaultValue="Disabled" disabled />
          </div>
        }
        after={
          <div style={row}>
            <TextInput defaultValue="gardener@example.com" />
            <TextInput defaultValue="Disabled" disabled />
          </div>
        }
      />
      <Compare
        name="ProgressBar"
        before={<old.ProgressBar value={42} />}
        after={<ProgressBar value={42} />}
      />
      <Compare
        name="Separator"
        before={<old.Separator />}
        after={<Separator />}
      />
      <Compare
        name="Hourglass"
        before={<old.Hourglass size={32} />}
        after={<Hourglass size={32} />}
      />
    </div>
  );
}
