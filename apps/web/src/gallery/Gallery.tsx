import { useState, type ReactNode } from 'react';
import * as old from 'react95';
import { Button } from '../ui/Button';
import { Frame } from '../ui/Frame';
import { GroupBox } from '../ui/GroupBox';
import { Hourglass } from '../ui/Hourglass';
import { Menu } from '../ui/Menu';
import { Radio, RadioGroup } from '../ui/Radio';
import { Select } from '../ui/Select';
import { Slider } from '../ui/Slider';
import { Tabs } from '../ui/Tabs';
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

const OPTIONS = [
  { value: 'annual', label: 'Annual' },
  { value: 'perennial', label: 'Perennial' },
];

function NewInteractive() {
  const [radio, setRadio] = useState('a');
  const [slider, setSlider] = useState(30);
  const [tab, setTab] = useState<'one' | 'two' | 'three'>('two');
  return {
    radio: (
      <RadioGroup value={radio} onValueChange={(v) => setRadio(v as string)}>
        <Radio value="a" label="Shut down the app?" />
        <Radio value="b" label="Restart the app?" />
        <Radio value="c" label="Disabled" disabled />
      </RadioGroup>
    ),
    select: (
      <Select
        options={OPTIONS}
        defaultValue="perennial"
        style={{ width: 200 }}
      />
    ),
    slider: (
      <Slider value={slider} onValueChange={setSlider} aria-label="Limit" />
    ),
    tabs: (
      <Tabs
        value={tab}
        onValueChange={setTab}
        tabs={[
          { value: 'one', label: 'Dashboard' },
          { value: 'two', label: 'Planters' },
          { value: 'three', label: 'Gateways' },
        ]}
      >
        Panel content
      </Tabs>
    ),
    menu: (
      <Menu.Root defaultOpen modal={false}>
        <Menu.Trigger render={<Button />}>Start</Menu.Trigger>
        <Menu.Popup side="bottom">
          <Menu.Item>Programs</Menu.Item>
          <Menu.Item>Settings</Menu.Item>
          <Menu.Separator />
          <Menu.Item>Shut Down...</Menu.Item>
        </Menu.Popup>
      </Menu.Root>
    ),
  };
}

/**
 * Dev-only page comparing the new Win95 components with the react95 ones
 * they replace, while both exist. Open /gallery.html on the dev server.
 */
export function Gallery() {
  const fresh = NewInteractive();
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
        name="Radio"
        before={
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <old.Radio
              label="Shut down the app?"
              checked
              onChange={() => undefined}
            />
            <old.Radio
              label="Restart the app?"
              checked={false}
              onChange={() => undefined}
            />
            <old.Radio label="Disabled" disabled checked={false} />
          </div>
        }
        after={fresh.radio}
      />
      <Compare
        name="Select"
        before={
          <old.SelectNative
            options={OPTIONS}
            value="perennial"
            width={200}
            onChange={() => undefined}
          />
        }
        after={fresh.select}
      />
      <Compare
        name="Slider"
        before={
          <input
            type="range"
            defaultValue={30}
            style={{ width: '100%', accentColor: '#000080' }}
            aria-label="Limit"
          />
        }
        after={fresh.slider}
      />
      <Compare
        name="Tabs"
        before={
          <>
            <old.Tabs value="two">
              <old.Tab value="one">Dashboard</old.Tab>
              <old.Tab value="two">Planters</old.Tab>
              <old.Tab value="three">Gateways</old.Tab>
            </old.Tabs>
            <old.TabBody>Panel content</old.TabBody>
          </>
        }
        after={fresh.tabs}
      />
      <Compare
        name="Menu"
        before={
          <div style={{ height: 200 }}>
            <old.Button>Start</old.Button>
            <old.MenuList style={{ position: 'absolute', minWidth: 200 }}>
              <old.MenuListItem>Programs</old.MenuListItem>
              <old.MenuListItem>Settings</old.MenuListItem>
              <old.Separator />
              <old.MenuListItem>Shut Down...</old.MenuListItem>
            </old.MenuList>
          </div>
        }
        after={<div style={{ height: 200 }}>{fresh.menu}</div>}
      />
      <Compare
        name="Hourglass"
        before={<old.Hourglass size={32} />}
        after={<Hourglass size={32} />}
      />
    </div>
  );
}
