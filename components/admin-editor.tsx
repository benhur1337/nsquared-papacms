"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import {
  DragDropProvider,
  useDraggable,
  useDroppable,
  type DragEndEvent,
} from "@dnd-kit/react";
import {
  Blocks,
  Box,
  Braces,
  Check,
  CircleDot,
  Columns2,
  GripVertical,
  Heading as HeadingIcon,
  Image as ImageIcon,
  LayoutTemplate,
  ListTree,
  LoaderCircle,
  MousePointerClick,
  Pilcrow,
  Rows2,
  Save,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  Upload,
  Video as VideoIcon,
  type LucideIcon,
} from "lucide-react";
import { savePageContent } from "@/lib/actions";
import { useUploadThing } from "@/lib/uploadthing";
import { EditablePageRenderer } from "@/components/editable-page-renderer";
import {
  type ContainerNode,
  type FlexAlignItems,
  type FlexJustifyContent,
  type ObjectFit,
  normalizePageDocument,
  type PageDocument,
  type PageNode,
  type SectionNode,
  type TextAlign,
} from "@/src/page-document";

type PaletteBlock = {
  type: "container" | "row" | "column" | "heading" | "paragraph" | "image" | "video" | "button";
  label: string;
  icon: LucideIcon;
};

const paletteBlocks: PaletteBlock[] = [
  { type: "container", label: "Container", icon: Box },
  { type: "row", label: "Row", icon: Columns2 },
  { type: "column", label: "Column", icon: Rows2 },
  { type: "heading", label: "Heading", icon: HeadingIcon },
  { type: "paragraph", label: "Paragraph", icon: Pilcrow },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "video", label: "Video", icon: VideoIcon },
  { type: "button", label: "Button", icon: MousePointerClick },
];

const nodeIcons: Record<PageNode["type"], LucideIcon> = {
  section: LayoutTemplate,
  container: Box,
  row: Columns2,
  column: Rows2,
  heading: HeadingIcon,
  paragraph: Pilcrow,
  image: ImageIcon,
  video: VideoIcon,
  button: MousePointerClick,
};

const alignItemsOptions: { label: string; value: FlexAlignItems }[] = [
  { label: "Start", value: "start" },
  { label: "Center", value: "center" },
  { label: "End", value: "end" },
  { label: "Stretch", value: "stretch" },
];

const justifyContentOptions: { label: string; value: FlexJustifyContent }[] = [
  { label: "Start", value: "start" },
  { label: "Center", value: "center" },
  { label: "End", value: "end" },
  { label: "Space between", value: "between" },
  { label: "Space around", value: "around" },
];

const textAlignOptions: { label: string; value: TextAlign }[] = [
  { label: "Left", value: "left" },
  { label: "Center", value: "center" },
  { label: "Right", value: "right" },
];

const objectFitOptions: { label: string; value: ObjectFit }[] = [
  { label: "Cover", value: "cover" },
  { label: "Contain", value: "contain" },
  { label: "Fill", value: "fill" },
];

export function AdminEditor({
  initialDocument,
  slug,
}: {
  initialDocument: PageDocument;
  slug: string;
}) {
  const [document, setDocument] = useState(() => normalizePageDocument(initialDocument));
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved" | "error">("saved");
  const [selectedId, setSelectedId] = useState(document.root.id);
  const [isPending, startTransition] = useTransition();
  const didMountRef = useRef(false);
  const selectedNode = useMemo(
    () => findNode(document.root, selectedId) ?? document.root,
    [document, selectedId],
  );
  const SelectedNodeIcon = nodeIcons[selectedNode.type];

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    setSaveStatus("unsaved");
  }, [document]);

  function addBlock(type: PaletteBlock["type"], containerId?: string) {
    const node = createNode(type);

    setDocument((current) => ({
      ...current,
      root: appendNodeToContainer(
        current.root,
        containerId ?? (selectedNode.type === "heading" ? current.root.id : selectedNode.id),
        node,
      ),
    }));
    setSelectedId(node.id);
  }

  function addBlockBefore(type: PaletteBlock["type"], beforeId: string) {
    const node = createNode(type);

    setDocument((current) => {
      const result = insertNodeBefore(current.root, beforeId, node);

      if (!result.inserted) {
        return current;
      }

      return {
        ...current,
        root: result.node,
      };
    });
    setSelectedId(node.id);
  }

  function updateNodeText(id: string, text: string) {
    setDocument((current) => ({
      ...current,
      root: updateNode(current.root, id, (node) => {
        if (node.type !== "heading" && node.type !== "paragraph") {
          return node;
        }

        return {
          ...node,
          props: {
            ...node.props,
            text,
          },
        };
      }),
    }));
  }

  function updateSelectedName(name: string) {
    setDocument((current) => ({
      ...current,
      root: updateNode(current.root, selectedId, (node) => {
        if (node.type === "section") {
          return {
            ...node,
            props: {
              ...node.props,
              name,
            },
          };
        }

        if (node.type === "container") {
          return {
            ...node,
            props: {
              ...node.props,
              name,
            },
          };
        }

        if (node.type === "row" || node.type === "column") {
          return {
            ...node,
            props: {
              ...node.props,
              name,
            },
          };
        }

        return node;
      }),
    }));
  }

  function updateSelectedFlexProp(
    key: "alignItems" | "justifyContent",
    value: FlexAlignItems | FlexJustifyContent,
  ) {
    setDocument((current) => ({
      ...current,
      root: updateNode(current.root, selectedId, (node) => {
        if (node.type !== "row" && node.type !== "column") {
          return node;
        }

        return {
          ...node,
          props: {
            ...node.props,
            [key]: value,
          },
        };
      }),
    }));
  }

  function updateSelectedSizeProp(key: "width" | "height", value: string) {
    setDocument((current) => ({
      ...current,
      root: updateNode(current.root, selectedId, (node) => {
        if (node.type !== "section" && node.type !== "container") {
          return node;
        }

        return {
          ...node,
          props: {
            ...node.props,
            [key]: value,
          },
        };
      }),
    }));
  }

  function updateSelectedProps(patch: Record<string, unknown>) {
    setDocument((current) => ({
      ...current,
      root: updateNode(current.root, selectedId, (node) => ({
        ...node,
        props: {
          ...node.props,
          ...patch,
        },
      }) as PageNode),
    }));
  }

  function deleteBlock(id: string) {
    if (id === document.root.id) {
      return;
    }

    setDocument((current) => ({
      ...current,
      root: deleteNode(current.root, id),
    }));
    setSelectedId(document.root.id);
  }

  function moveBlock(sourceId: string, targetId: string) {
    if (sourceId === document.root.id || sourceId === targetId) {
      return;
    }

    setDocument((current) => {
      const moved = moveNodeBefore(current.root, sourceId, targetId);

      if (!moved) {
        return current;
      }

      return {
        ...current,
        root: moved,
      };
    });
    setSelectedId(sourceId);
  }

  function moveIntoContainer(sourceId: string, containerId: string) {
    if (sourceId === document.root.id || sourceId === containerId) {
      return;
    }

    setDocument((current) => {
      const moved = moveNodeInto(current.root, sourceId, containerId);

      if (!moved) {
        return current;
      }

      return {
        ...current,
        root: moved,
      };
    });
    setSelectedId(sourceId);
  }

  function save() {
    startTransition(() => {
      void (async () => {
        setSaveStatus("saving");

        try {
          await savePageContent(slug, document);
          setSaveStatus("saved");
        } catch {
          setSaveStatus("error");
        }
      })();
    });
  }

  function resolveDropContainerId(targetId: unknown): string | null {
    if (typeof targetId !== "string") {
      return null;
    }

    const id = targetId.startsWith("canvas-into-")
      ? targetId.replace("canvas-into-", "")
      : targetId.startsWith("outline-into-")
        ? targetId.replace("outline-into-", "")
        : targetId === "page-canvas"
          ? document.root.id
          : null;

    if (!id) {
      return null;
    }

    const node = findNode(document.root, id);

    return node && isContainerNode(node) ? node.id : null;
  }

  function resolveDropBeforeId(targetId: unknown): string | null {
    if (typeof targetId !== "string" || !targetId.startsWith("outline-before-")) {
      return null;
    }

    return targetId.replace("outline-before-", "");
  }

  return (
    <DragDropProvider
      onDragEnd={(event: DragEndEvent) => {
        if (event.canceled) {
          return;
        }

        const sourceId = event.operation.source?.id;
        const targetId = event.operation.target?.id;
        const blockType = event.operation.source?.data?.type;
        const paletteBlockType = isPaletteBlockType(blockType) ? blockType : null;
        const containerId = resolveDropContainerId(targetId);
        const beforeId = resolveDropBeforeId(targetId);

        if (paletteBlockType) {
          if (containerId) {
            addBlock(paletteBlockType, containerId);
          } else if (beforeId) {
            addBlockBefore(paletteBlockType, beforeId);
          }
          return;
        }

        if (typeof sourceId === "string" && sourceId.startsWith("outline-")) {
          const draggedId = sourceId.replace("outline-", "");

          if (containerId) {
            moveIntoContainer(draggedId, containerId);
          } else if (beforeId) {
            moveBlock(draggedId, beforeId);
          }
        }
      }}
    >
      <main className="grid h-screen grid-cols-[260px_1fr_320px] overflow-hidden bg-zinc-100 text-zinc-950">
        <aside className="flex min-h-0 flex-col border-r border-zinc-200 bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-950 text-white">
                <Blocks className="h-4 w-4" />
              </div>
              <h1 className="text-sm font-semibold tracking-tight">PapaCMS</h1>
            </div>
            <SaveStatusBadge isPending={isPending} saveStatus={saveStatus} />
          </div>

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
            <div className="space-y-2.5">
              <SectionHeading icon={Blocks} title="Blocks" />
              <div className="grid grid-cols-2 gap-2">
                {paletteBlocks.map((block) => (
                  <PaletteItem
                    addBlock={addBlock}
                    key={block.type}
                    block={block}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <SectionHeading icon={ListTree} title="Outline" />
              <div className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-1.5">
                <NodeOutline
                  deleteBlock={deleteBlock}
                  node={document.root}
                  selectedId={selectedId}
                  setSelectedId={setSelectedId}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-zinc-200 p-4">
            <button
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 px-3 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
              disabled={isPending}
              onClick={save}
              type="button"
            >
              {isPending ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save
            </button>
          </div>
        </aside>

        <Canvas
          document={document}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          updateNodeText={updateNodeText}
        />

        <aside className="flex min-h-0 flex-col border-l border-zinc-200 bg-white">
          <div className="flex shrink-0 items-center gap-2 border-b border-zinc-200 px-4 py-3.5">
            <SlidersHorizontal className="h-4 w-4 text-zinc-400" />
            <h2 className="text-sm font-semibold tracking-tight">Inspector</h2>
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-medium capitalize text-zinc-600">
              <SelectedNodeIcon className="h-3 w-3" />
              {selectedNode.type}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {isContainerNode(selectedNode) ? (
              <div className="divide-y divide-zinc-100">
                <InspectorSection title="Layout">
                  <TextInput label="Name" onChange={updateSelectedName} value={selectedNode.props.name} />

                  {selectedNode.type === "row" || selectedNode.type === "column" ? (
                    <>
                      <SelectInput
                        label="Align items"
                        onChange={(value) => updateSelectedFlexProp("alignItems", value)}
                        options={alignItemsOptions}
                        value={selectedNode.props.alignItems}
                      />
                      <SelectInput
                        label="Justify content"
                        onChange={(value) => updateSelectedFlexProp("justifyContent", value)}
                        options={justifyContentOptions}
                        value={selectedNode.props.justifyContent}
                      />
                    </>
                  ) : null}
                  {selectedNode.type === "section" || selectedNode.type === "container" ? (
                    <>
                      <TextInput label="Width" onChange={(width) => updateSelectedSizeProp("width", width)} value={selectedNode.props.width} />
                      <TextInput label="Height" onChange={(height) => updateSelectedSizeProp("height", height)} value={selectedNode.props.height} />
                    </>
                  ) : null}
                </InspectorSection>
                <InspectorSection title="Spacing">
                  <SpacingControls node={selectedNode} updateSelectedProps={updateSelectedProps} />
                </InspectorSection>
                <InspectorSection title="Border">
                  <BorderControls node={selectedNode} updateSelectedProps={updateSelectedProps} />
                </InspectorSection>
              </div>
            ) : selectedNode.type === "heading" || selectedNode.type === "paragraph" ? (
              <div className="divide-y divide-zinc-100">
                <InspectorSection title="Content">
                  <label className="block text-sm">
                    <span className="mb-1.5 block font-medium text-zinc-600">Text</span>
                    <textarea
                      className="min-h-24 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
                      onChange={(event) => updateNodeText(selectedId, event.target.value)}
                      value={selectedNode.props.text}
                    />
                  </label>
                </InspectorSection>
                <InspectorSection title="Typography">
                  <TypographyControls
                    node={selectedNode}
                    updateSelectedProps={updateSelectedProps}
                  />
                </InspectorSection>
                <InspectorSection title="Border">
                  <BorderControls node={selectedNode} updateSelectedProps={updateSelectedProps} />
                </InspectorSection>
              </div>
            ) : selectedNode.type === "image" ? (
              <div className="divide-y divide-zinc-100">
                <InspectorSection title="Source">
                  <UploadInput
                    accept="image/*"
                    endpoint="imageUploader"
                    label="Source"
                    onChange={(src) => updateSelectedProps({ src })}
                    value={selectedNode.props.src}
                  />
                  <TextInput label="Alt text" onChange={(alt) => updateSelectedProps({ alt })} value={selectedNode.props.alt} />
                </InspectorSection>
                <InspectorSection title="Size">
                  <TextInput
                    label="Width"
                    onChange={(width) => updateSelectedProps({ width: Number(width) || 1 })}
                    value={String(selectedNode.props.width)}
                  />
                  <TextInput
                    label="Height"
                    onChange={(height) => updateSelectedProps({ height: Number(height) || 1 })}
                    value={String(selectedNode.props.height)}
                  />
                  <SelectInput
                    label="Object fit"
                    onChange={(objectFit) => updateSelectedProps({ objectFit })}
                    options={objectFitOptions}
                    value={selectedNode.props.objectFit}
                  />
                </InspectorSection>
                <InspectorSection title="Border">
                  <BorderControls node={selectedNode} updateSelectedProps={updateSelectedProps} />
                </InspectorSection>
              </div>
            ) : selectedNode.type === "video" ? (
              <div className="divide-y divide-zinc-100">
                <InspectorSection title="Source">
                  <UploadInput
                    accept="video/*"
                    endpoint="videoUploader"
                    label="Source"
                    onChange={(src) => updateSelectedProps({ src })}
                    value={selectedNode.props.src}
                  />
                </InspectorSection>
                <InspectorSection title="Size">
                  <TextInput label="Width" onChange={(width) => updateSelectedProps({ width })} value={selectedNode.props.width} />
                  <TextInput label="Height" onChange={(height) => updateSelectedProps({ height })} value={selectedNode.props.height} />
                </InspectorSection>
                <InspectorSection title="Playback">
                  <div className="grid grid-cols-2 gap-2">
                    <CheckboxInput label="Controls" onChange={(controls) => updateSelectedProps({ controls })} value={selectedNode.props.controls} />
                    <CheckboxInput label="Autoplay" onChange={(autoplay) => updateSelectedProps({ autoplay })} value={selectedNode.props.autoplay} />
                    <CheckboxInput label="Loop" onChange={(loop) => updateSelectedProps({ loop })} value={selectedNode.props.loop} />
                    <CheckboxInput label="Muted" onChange={(muted) => updateSelectedProps({ muted })} value={selectedNode.props.muted} />
                  </div>
                </InspectorSection>
                <InspectorSection title="Border">
                  <BorderControls node={selectedNode} updateSelectedProps={updateSelectedProps} />
                </InspectorSection>
              </div>
            ) : selectedNode.type === "button" ? (
              <div className="divide-y divide-zinc-100">
                <InspectorSection title="Content">
                  <TextInput label="Text" onChange={(text) => updateSelectedProps({ text })} value={selectedNode.props.text} />
                  <UploadInput
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
                    endpoint="documentUploader"
                    label="Href"
                    onChange={(href) => updateSelectedProps({ href })}
                    value={selectedNode.props.href}
                  />
                </InspectorSection>
                <InspectorSection title="Typography">
                  <TypographyControls node={selectedNode} updateSelectedProps={updateSelectedProps} />
                </InspectorSection>
                <InspectorSection title="Colors">
                  <ColorInput label="Background" onChange={(backgroundColor) => updateSelectedProps({ backgroundColor })} value={selectedNode.props.backgroundColor} />
                  <ColorInput label="Hover text" onChange={(hoverColor) => updateSelectedProps({ hoverColor })} value={selectedNode.props.hoverColor} />
                  <ColorInput label="Hover background" onChange={(hoverBackgroundColor) => updateSelectedProps({ hoverBackgroundColor })} value={selectedNode.props.hoverBackgroundColor} />
                </InspectorSection>
                <InspectorSection title="Border">
                  <BorderControls node={selectedNode} updateSelectedProps={updateSelectedProps} />
                </InspectorSection>
              </div>
            ) : null}

            <div className="mt-2 space-y-2.5 border-t border-zinc-100 pt-5">
              <SectionHeading icon={Braces} title="Page JSON" />
              <pre className="max-h-[40vh] overflow-auto rounded-lg bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-100">
                {JSON.stringify(document, null, 2)}
              </pre>
            </div>
          </div>
        </aside>
      </main>
    </DragDropProvider>
  );
}

function SectionHeading({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
      <Icon className="h-3.5 w-3.5" />
      {title}
    </h2>
  );
}

function InspectorSection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="space-y-3 py-5 first:pt-0 last:pb-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        {title}
      </p>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

const saveStatusMeta = {
  saved: {
    icon: Check,
    label: "Saved",
    className: "bg-emerald-50 text-emerald-600",
  },
  saving: {
    icon: LoaderCircle,
    label: "Saving",
    className: "bg-zinc-100 text-zinc-500",
  },
  unsaved: {
    icon: CircleDot,
    label: "Unsaved",
    className: "bg-amber-50 text-amber-600",
  },
  error: {
    icon: TriangleAlert,
    label: "Save failed",
    className: "bg-red-50 text-red-600",
  },
} as const;

function SaveStatusBadge({
  isPending,
  saveStatus,
}: {
  isPending: boolean;
  saveStatus: "saved" | "saving" | "unsaved" | "error";
}) {
  const status = saveStatus === "saved" && isPending ? "saving" : saveStatus;
  const meta = saveStatusMeta[status];
  const Icon = meta.icon;
  const isSpinning = status === "saving";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${meta.className}`}
    >
      <Icon className={`h-3 w-3 ${isSpinning ? "animate-spin" : ""}`} />
      {meta.label}
    </span>
  );
}

function PaletteItem({
  addBlock,
  block,
}: {
  addBlock: (type: PaletteBlock["type"]) => void;
  block: PaletteBlock;
}) {
  const { ref, isDragging } = useDraggable({
    id: `palette-${block.type}`,
    data: {
      type: block.type,
    },
  });
  const Icon = block.icon;

  return (
    <button
      className="group flex flex-col items-start gap-2 rounded-lg border border-zinc-200 bg-white p-2.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-zinc-950/20 hover:shadow-md active:translate-y-0 disabled:pointer-events-none disabled:opacity-40"
      disabled={isDragging}
      onClick={() => addBlock(block.type)}
      ref={ref}
      type="button"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-100 text-zinc-500 transition-colors group-hover:bg-zinc-950 group-hover:text-white">
        <Icon className="h-4 w-4" />
      </span>
      <span className="text-xs font-medium text-zinc-700">{block.label}</span>
    </button>
  );
}

function Canvas({
  document,
  selectedId,
  setSelectedId,
  updateNodeText,
}: {
  document: PageDocument;
  selectedId: string;
  setSelectedId: (id: string) => void;
  updateNodeText: (id: string, text: string) => void;
}) {
  const { ref, isDropTarget } = useDroppable({ collisionPriority: 0, id: "page-canvas" });

  return (
    <section className="min-h-0 overflow-auto p-6">
      <div
        className={`min-h-[calc(100vh-3rem)] rounded-xl border-2 border-dashed bg-white transition-colors ${
          isDropTarget ? "border-zinc-950 bg-zinc-50" : "border-zinc-200"
        }`}
        ref={ref}
      >
        <div className="flex items-center gap-2 rounded-t-xl border-b border-zinc-200 bg-white px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
          </div>
          <span className="ml-2 text-xs font-medium uppercase tracking-wider text-zinc-400">
            Canvas
          </span>
        </div>
        <div
          className="p-6"
          style={{
            backgroundImage: "radial-gradient(circle, #e4e4e7 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          <div
            className="mx-auto h-[min(720px,calc(100vh-10rem))] w-full max-w-[1100px] overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg ring-1 ring-zinc-950/5"
            onClick={() => setSelectedId(document.root.id)}
          >
            <EditableFrame isSelected={selectedId === document.root.id}>
              <EditablePageRenderer
                document={document}
                onTextChange={(id, text) => {
                  setSelectedId(id);
                  updateNodeText(id, text);
                }}
                onSelect={setSelectedId}
                selectedId={selectedId}
                surface="preview"
              />
            </EditableFrame>
          </div>
        </div>
      </div>
    </section>
  );
}

function EditableFrame({
  children,
  isSelected,
}: {
  children: ReactNode;
  isSelected: boolean;
}) {
  return (
    <div className={`h-full ${isSelected ? "outline outline-2 outline-zinc-950" : ""}`}>
      {children}
    </div>
  );
}

function NodeOutline({
  deleteBlock,
  node,
  selectedId,
  setSelectedId,
  depth = 0,
}: {
  deleteBlock: (id: string) => void;
  node: PageNode;
  selectedId: string;
  setSelectedId: (id: string) => void;
  depth?: number;
}) {
  const canDrag = depth > 0;
  const canDropInto = isContainerNode(node);
  const { ref: draggableRef, handleRef, isDragging } = useDraggable({
    disabled: !canDrag,
    id: `outline-${node.id}`,
  });
  const { ref: beforeDropRef, isDropTarget: isBeforeDropTarget } = useDroppable({
    disabled: !canDrag,
    id: `outline-before-${node.id}`,
  });
  const { ref: intoDropRef, isDropTarget: isIntoDropTarget } = useDroppable({
    disabled: !canDropInto,
    id: `outline-into-${node.id}`,
  });

  function setRowRef(element: Element | null) {
    draggableRef(element);
    intoDropRef(element);
  }

  const NodeIcon = nodeIcons[node.type];

  return (
    <div>
      {canDrag ? (
        <div
          className={`mx-1 my-0.5 h-1.5 rounded-full transition-colors ${
            isBeforeDropTarget ? "bg-blue-500" : "bg-transparent"
          }`}
          ref={beforeDropRef}
        />
      ) : null}
      <div
        className={`group flex items-center gap-1 rounded-md border transition-colors ${
          selectedId === node.id ? "border-transparent bg-zinc-950 text-white" : "border-transparent hover:bg-zinc-100"
        } ${isIntoDropTarget ? "border-blue-500 bg-blue-50" : ""} ${isDragging ? "opacity-50" : ""}`}
        ref={setRowRef}
      >
        {canDrag ? (
          <button
            aria-label={`Drag ${node.type}`}
            className={`ml-1 flex h-6 w-5 shrink-0 items-center justify-center rounded text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing ${
              selectedId === node.id ? "text-zinc-400 hover:bg-white/20 hover:text-white" : "hover:bg-zinc-200 hover:text-zinc-600"
            }`}
            ref={handleRef}
            type="button"
          >
            <GripVertical className="h-3.5 w-3.5" />
          </button>
        ) : null}
        <button
          className="flex min-w-0 flex-1 items-center gap-1.5 truncate py-1.5 pr-2 text-left text-sm"
          onClick={() => setSelectedId(node.id)}
          style={{ paddingLeft: `${depth * 16 + (canDrag ? 0 : 8)}px` }}
          type="button"
        >
          <NodeIcon
            className={`h-3.5 w-3.5 shrink-0 ${selectedId === node.id ? "text-white" : "text-zinc-400"}`}
          />
          <span className="truncate">{getOutlineLabel(node)}</span>
        </button>
        {depth > 0 ? (
          <button
            aria-label={`Delete ${node.type}`}
            className={`mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded opacity-0 transition-opacity group-hover:opacity-100 ${
              selectedId === node.id ? "hover:bg-white/20" : "hover:bg-zinc-200"
            }`}
            onClick={(event) => {
              event.stopPropagation();
              deleteBlock(node.id);
            }}
            type="button"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
      {isContainerNode(node)
        ? (
            <>
              {node.children.map((child) => (
                <NodeOutline
                  deleteBlock={deleteBlock}
                  depth={depth + 1}
                  key={child.id}
                  node={child}
                  selectedId={selectedId}
                  setSelectedId={setSelectedId}
                />
              ))}
              {isIntoDropTarget ? (
                <div style={{ paddingLeft: `${(depth + 1) * 16 + 8}px` }}>
                  <OutlineInsertionIndicator />
                </div>
              ) : null}
            </>
          )
        : null}
    </div>
  );
}

function OutlineInsertionIndicator() {
  return (
    <div className="my-1 h-1 rounded-full bg-blue-500" />
  );
}

function TextInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <input
        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
    </label>
  );
}

function UploadInput({
  accept,
  endpoint,
  label,
  onChange,
  value,
}: {
  accept: string;
  endpoint: "imageUploader" | "videoUploader" | "documentUploader";
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const { startUpload, isUploading } = useUploadThing(endpoint, {
    onClientUploadComplete: (files) => {
      const url = files[0]?.serverData?.url;

      if (url) {
        onChange(url);
      }

      setError(null);
    },
    onUploadError: (uploadError) => {
      setError(uploadError.message);
    },
  });

  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <div className="flex gap-2">
        <input
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          onChange={(event) => onChange(event.target.value)}
          value={value}
        />
        <button
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-300 text-zinc-500 transition-colors hover:border-zinc-950/20 hover:bg-zinc-50 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          {isUploading ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
        </button>
        <input
          accept={accept}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";

            if (file) {
              void startUpload([file]);
            }
          }}
          ref={fileInputRef}
          type="file"
        />
      </div>
      {error ? <p className="mt-1.5 text-xs text-red-600">{error}</p> : null}
    </label>
  );
}

function ColorInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <div className="flex gap-2">
        <input
          className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-zinc-300 bg-white p-1"
          onChange={(event) => onChange(event.target.value)}
          type="color"
          value={value}
        />
        <input
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
          onChange={(event) => onChange(event.target.value)}
          value={value}
        />
      </div>
    </label>
  );
}

function SelectInput<T extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: T) => void;
  options: { label: string; value: T }[];
  value: T;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-600">{label}</span>
      <select
        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-zinc-950 focus:ring-2 focus:ring-zinc-950/10"
        onChange={(event) => onChange(event.target.value as T)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function CheckboxInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: boolean) => void;
  value: boolean;
}) {
  return (
    <label className="flex items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700 transition-colors has-[:checked]:border-zinc-950/20 has-[:checked]:bg-zinc-50">
      <input
        checked={value}
        className="h-3.5 w-3.5 accent-zinc-950"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
      {label}
    </label>
  );
}

function TypographyControls({
  node,
  updateSelectedProps,
}: {
  node: Extract<PageNode, { type: "heading" | "paragraph" | "button" }>;
  updateSelectedProps: (patch: Record<string, unknown>) => void;
}) {
  return (
    <>
      <TextInput label="Font size" onChange={(fontSize) => updateSelectedProps({ fontSize })} value={node.props.fontSize} />
      <TextInput label="Font weight" onChange={(fontWeight) => updateSelectedProps({ fontWeight })} value={node.props.fontWeight} />
      <SelectInput
        label="Text align"
        onChange={(textAlign) => updateSelectedProps({ textAlign })}
        options={textAlignOptions}
        value={node.props.textAlign}
      />
      <ColorInput label="Color" onChange={(color) => updateSelectedProps({ color })} value={node.props.color} />
    </>
  );
}

function SpacingControls({
  node,
  updateSelectedProps,
}: {
  node: ContainerNode;
  updateSelectedProps: (patch: Record<string, unknown>) => void;
}) {
  return (
    <>
      <TextInput label="Gap" onChange={(gap) => updateSelectedProps({ gap })} value={node.props.gap} />
      <TextInput label="Padding" onChange={(padding) => updateSelectedProps({ padding })} value={node.props.padding} />
      <TextInput label="Margin" onChange={(margin) => updateSelectedProps({ margin })} value={node.props.margin} />
    </>
  );
}

function BorderControls({
  node,
  updateSelectedProps,
}: {
  node: PageNode;
  updateSelectedProps: (patch: Record<string, unknown>) => void;
}) {
  return (
    <>
      <TextInput label="Border width" onChange={(borderWidth) => updateSelectedProps({ borderWidth })} value={node.props.borderWidth} />
      <ColorInput label="Border color" onChange={(borderColor) => updateSelectedProps({ borderColor })} value={node.props.borderColor} />
      <TextInput label="Border radius" onChange={(borderRadius) => updateSelectedProps({ borderRadius })} value={node.props.borderRadius} />
    </>
  );
}

function createNode(type: PaletteBlock["type"]): PageNode {
  const id = `${type}-${crypto.randomUUID()}`;

  if (type === "container") {
    return {
      id,
      type,
      props: {
        name: "Container",
        width: "100%",
        height: "auto",
        borderWidth: "0rem",
        borderColor: "#000000",
        borderRadius: "0rem",
        padding: "0rem",
        margin: "0rem",
        gap: "0rem",
      },
      children: [],
    };
  }

  if (type === "heading") {
    return {
      id,
      type,
      props: {
        text: "New heading",
        fontSize: "2rem",
        fontWeight: "700",
        textAlign: "left",
        color: "#111111",
        borderWidth: "0rem",
        borderColor: "#000000",
        borderRadius: "0rem",
      },
    };
  }

  if (type === "paragraph") {
    return {
      id,
      type,
      props: {
        text: "New paragraph",
        fontSize: "1rem",
        fontWeight: "400",
        textAlign: "left",
        color: "#111111",
        borderWidth: "0rem",
        borderColor: "#000000",
        borderRadius: "0rem",
      },
    };
  }

  if (type === "image") {
    return {
      id,
      type,
      props: {
        src: "/next.svg",
        alt: "",
        width: 640,
        height: 360,
        objectFit: "contain",
        borderWidth: "0rem",
        borderColor: "#000000",
        borderRadius: "0rem",
      },
    };
  }

  if (type === "video") {
    return {
      id,
      type,
      props: {
        src: "",
        width: "40rem",
        height: "22.5rem",
        controls: true,
        autoplay: false,
        loop: false,
        muted: false,
        borderWidth: "0rem",
        borderColor: "#000000",
        borderRadius: "0rem",
      },
    };
  }

  if (type === "button") {
    return {
      id,
      type,
      props: {
        text: "Button",
        href: "#",
        fontSize: "1rem",
        fontWeight: "600",
        textAlign: "center",
        color: "#ffffff",
        backgroundColor: "#111111",
        hoverColor: "#ffffff",
        hoverBackgroundColor: "#333333",
        borderWidth: "0rem",
        borderColor: "#000000",
        borderRadius: "0rem",
      },
    };
  }

  if (type === "row") {
    return {
      id,
      type,
      props: {
        name: "Row",
        alignItems: "stretch",
        justifyContent: "start",
        borderWidth: "0rem",
        borderColor: "#000000",
        borderRadius: "0rem",
        padding: "0rem",
        margin: "0rem",
        gap: "1rem",
      },
      children: [],
    };
  }

  return {
    id,
    type,
    props: {
      name: "Column",
      alignItems: "stretch",
      justifyContent: "start",
      borderWidth: "0rem",
      borderColor: "#000000",
      borderRadius: "0rem",
      padding: "0rem",
      margin: "0rem",
      gap: "1rem",
    },
    children: [],
  };
}

function appendNodeToContainer(root: SectionNode, containerId: string, node: PageNode): SectionNode {
  return updateNode(root, containerId, (current) => {
    if (!isContainerNode(current)) {
      return current;
    }

    return {
      ...current,
      children: [...current.children, node],
    };
  });
}

function findNode(node: PageNode, id: string): PageNode | null {
  if (node.id === id) {
    return node;
  }

  if (!isContainerNode(node)) {
    return null;
  }

  for (const child of node.children) {
    const match = findNode(child, id);
    if (match) {
      return match;
    }
  }

  return null;
}

function updateNode(
  node: SectionNode,
  id: string,
  updater: (node: PageNode) => PageNode,
): SectionNode {
  const updated = node.id === id ? updater(node) : node;
  if (updated.type !== "section") {
    return node;
  }

  return {
    ...updated,
    children: updated.children.map((child) => {
      if (child.id === id) {
        return updater(child);
      }

      if (isContainerNode(child)) {
        return updateChildNode(child, id, updater);
      }

      return child;
    }),
  };
}

function updateChildNode(
  node: ContainerNode,
  id: string,
  updater: (node: PageNode) => PageNode,
): ContainerNode {
  const updated = node.id === id ? updater(node) : node;
  if (!isContainerNode(updated)) {
    return node;
  }

  return {
    ...updated,
    children: updated.children.map((child) => {
      if (child.id === id) {
        return updater(child);
      }

      if (isContainerNode(child)) {
        return updateChildNode(child, id, updater);
      }

      return child;
    }),
  };
}

function deleteNode(node: SectionNode, id: string): SectionNode {
  return {
    ...node,
    children: node.children
      .filter((child) => child.id !== id)
      .map((child) => {
        if (isContainerNode(child)) {
          return deleteChildNode(child, id);
        }

        return child;
      }),
  };
}

function deleteChildNode(node: ContainerNode, id: string): ContainerNode {
  return {
    ...node,
    children: node.children
      .filter((child) => child.id !== id)
      .map((child) => {
        if (isContainerNode(child)) {
          return deleteChildNode(child, id);
        }

        return child;
      }),
  };
}

function moveNodeBefore(
  root: SectionNode,
  sourceId: string,
  targetId: string,
): SectionNode | null {
  const source = findNode(root, sourceId);
  const target = findNode(root, targetId);

  if (!source || !target || source.id === root.id || isDescendant(source, targetId)) {
    return null;
  }

  const withoutSource = removeNode(root, sourceId);
  const withInsertedSource = insertNodeBefore(withoutSource, targetId, source);

  return withInsertedSource.inserted ? withInsertedSource.node : null;
}

function moveNodeInto(
  root: SectionNode,
  sourceId: string,
  containerId: string,
): SectionNode | null {
  const source = findNode(root, sourceId);
  const target = findNode(root, containerId);

  if (
    !source ||
    !target ||
    source.id === root.id ||
    source.id === containerId ||
    !isContainerNode(target) ||
    isDescendant(source, containerId)
  ) {
    return null;
  }

  const withoutSource = removeNode(root, sourceId);

  return appendNodeToContainer(withoutSource, containerId, source);
}

function removeNode(node: SectionNode, id: string): SectionNode {
  return {
    ...node,
    children: node.children
      .filter((child) => child.id !== id)
      .map((child) => {
        if (isContainerNode(child)) {
          return removeChildNode(child, id);
        }

        return child;
      }),
  };
}

function removeChildNode(node: ContainerNode, id: string): ContainerNode {
  return {
    ...node,
    children: node.children
      .filter((child) => child.id !== id)
      .map((child) => {
        if (isContainerNode(child)) {
          return removeChildNode(child, id);
        }

        return child;
      }),
  };
}

function insertNodeBefore(
  node: SectionNode,
  targetId: string,
  source: PageNode,
): { node: SectionNode; inserted: boolean } {
  let inserted = false;
  const children: PageNode[] = [];

  for (const child of node.children) {
    if (child.id === targetId) {
      children.push(source);
      inserted = true;
    }

    if (isContainerNode(child)) {
      const result = insertNodeBeforeChild(child, targetId, source);
      children.push(result.node);
      inserted = inserted || result.inserted;
    } else {
      children.push(child);
    }
  }

  return {
    node: {
      ...node,
      children,
    },
    inserted,
  };
}

function insertNodeBeforeChild(
  node: ContainerNode,
  targetId: string,
  source: PageNode,
): { node: ContainerNode; inserted: boolean } {
  let inserted = false;
  const children: PageNode[] = [];

  for (const child of node.children) {
    if (child.id === targetId) {
      children.push(source);
      inserted = true;
    }

    if (isContainerNode(child)) {
      const result = insertNodeBeforeChild(child, targetId, source);
      children.push(result.node);
      inserted = inserted || result.inserted;
    } else {
      children.push(child);
    }
  }

  return {
    node: {
      ...node,
      children,
    },
    inserted,
  };
}

function isDescendant(node: PageNode, id: string): boolean {
  if (!isContainerNode(node)) {
    return false;
  }

  return node.children.some((child) => child.id === id || isDescendant(child, id));
}

function getOutlineLabel(node: PageNode): string {
  if (node.type === "heading" || node.type === "paragraph" || node.type === "button") {
    return node.props.text;
  }

  if (node.type === "image") {
    return node.props.alt || "Image";
  }

  if (node.type === "video") {
    return "Video";
  }

  if (node.type === "section") {
    return node.props.name || "Main";
  }

  return node.props.name;
}

function isPaletteBlockType(value: unknown): value is PaletteBlock["type"] {
  return value === "container" ||
    value === "row" ||
    value === "column" ||
    value === "heading" ||
    value === "paragraph" ||
    value === "image" ||
    value === "video" ||
    value === "button";
}

function isContainerNode(node: PageNode): node is ContainerNode {
  return node.type === "section" ||
    node.type === "container" ||
    node.type === "row" ||
    node.type === "column";
}
