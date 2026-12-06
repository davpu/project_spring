import { useState, type ReactNode } from 'react';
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

/** One component, named on the left. */
function Example({ name, demo }: { name: string; demo: ReactNode }) {
  return (
    <section style={{ display: 'contents' }}>
      <h2 style={{ fontWeight: 'bold', alignSelf: 'center' }}>{name}</h2>
      <div>{demo}</div>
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
 * Dev-only page showing every Win95 component in ui/, for checking how they
 * look after a change. Open /gallery.html on the dev server.
 */
export function Gallery() {
  const fresh = NewInteractive();
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '140px 1fr',
        gap: '16px 24px',
        padding: 16,
        background: 'var(--c-material)',
        minHeight: '100vh',
        boxSizing: 'border-box',
      }}
    >
      <Example
        name="Button"
        demo={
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
      <Example
        name="Frame"
        demo={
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
      <Example
        name="GroupBox"
        demo={<GroupBox label="Readings">Content</GroupBox>}
      />
      <Example
        name="TextInput"
        demo={
          <div style={row}>
            <TextInput defaultValue="gardener@example.com" />
            <TextInput defaultValue="Disabled" disabled />
          </div>
        }
      />
      <Example name="ProgressBar" demo={<ProgressBar value={42} />} />
      <Example name="Separator" demo={<Separator />} />
      <Example name="Radio" demo={fresh.radio} />
      <Example name="Select" demo={fresh.select} />
      <Example name="Slider" demo={fresh.slider} />
      <Example name="Tabs" demo={fresh.tabs} />
      <Example
        name="Menu"
        demo={<div style={{ height: 200 }}>{fresh.menu}</div>}
      />
      <Example name="Hourglass" demo={<Hourglass size={32} />} />
    </div>
  );
}
