export type PageDocument = {
  version: 1;
  root: SectionNode;
};

export type PageNode =
  | SectionNode
  | ContainerBlockNode
  | RowNode
  | ColumnNode
  | HeadingNode
  | ParagraphNode
  | ImageNode
  | VideoNode
  | GalleryNode
  | ButtonNode
  | FormNode;
export type ContainerNode = SectionNode | ContainerBlockNode | RowNode | ColumnNode;
export type FlexAlignItems = "start" | "center" | "end" | "stretch";
export type FlexJustifyContent = "start" | "center" | "end" | "between" | "around";
export type TextAlign = "left" | "center" | "right";
export type ObjectFit = "contain" | "cover" | "fill";

export type BorderProps = {
  borderWidth: string;
  borderColor: string;
  borderRadius: string;
};

export type SpacingProps = {
  padding: string;
  margin: string;
  gap: string;
};

export type TypographyProps = BorderProps & {
  fontSize: string;
  fontWeight: string;
  textAlign: TextAlign;
  color: string;
};

export type SectionNode = {
  id: string;
  type: "section";
  props: {
    name: string;
    width: string;
    height: string;
  } & BorderProps & SpacingProps;
  children: PageNode[];
};

export type ContainerBlockNode = {
  id: string;
  type: "container";
  props: {
    name: string;
    width: string;
    height: string;
  } & BorderProps & SpacingProps;
  children: PageNode[];
};

export type RowNode = {
  id: string;
  type: "row";
  props: {
    name: string;
    alignItems: FlexAlignItems;
    justifyContent: FlexJustifyContent;
  } & BorderProps & SpacingProps;
  children: PageNode[];
};

export type ColumnNode = {
  id: string;
  type: "column";
  props: {
    name: string;
    alignItems: FlexAlignItems;
    justifyContent: FlexJustifyContent;
  } & BorderProps & SpacingProps;
  children: PageNode[];
};

export type HeadingNode = {
  id: string;
  type: "heading";
  props: TypographyProps & {
    text: string;
  };
};

export type ParagraphNode = {
  id: string;
  type: "paragraph";
  props: TypographyProps & {
    text: string;
  };
};

export type ImageSize = number | `${number}%`;

export type ImageNode = {
  id: string;
  type: "image";
  props: BorderProps & {
    src: string;
    alt: string;
    width: ImageSize; // pixels (number) or a percentage of the container (e.g. "50%")
    height: ImageSize;
    objectFit: ObjectFit;
  };
};

export type VideoNode = {
  id: string;
  type: "video";
  props: BorderProps & {
    src: string;
    width: string;
    height: string;
    controls: boolean;
    autoplay: boolean;
    loop: boolean;
    muted: boolean;
  };
};

export type GalleryImage = {
  id: string;
  src: string;
  alt: string;
};

export type GalleryNode = {
  id: string;
  type: "gallery";
  props: BorderProps & {
    images: GalleryImage[];
    width: string;
    height: string;
    objectFit: ObjectFit;
    autoplay: boolean;
    interval: number; // seconds between slides when autoplay is on
    showArrows: boolean;
    showDots: boolean;
  };
};

export type FormNode = {
  id: string;
  type: "form";
  props: {
    formId: number | null;
  };
};

export type ButtonNode = {
  id: string;
  type: "button";
  props: TypographyProps & {
    text: string;
    href: string;
    backgroundColor: string;
    hoverColor: string;
    hoverBackgroundColor: string;
  };
};

export const welcomePageDocument: PageDocument = {
  version: 1,
  root: {
    id: "root-section",
    type: "section",
    props: {
      name: "Main",
      width: "100%",
      height: "auto",
      ...defaultBorderProps(),
      ...defaultSpacingProps(),
    },
    children: [
      {
        id: "welcome-heading",
        type: "heading",
        props: {
          text: "Welcome to PapaCMS",
          ...defaultTypographyProps("2rem", "700"),
        },
      },
    ],
  },
};

export function normalizePageDocument(value: unknown): PageDocument {
  if (!isRecord(value)) {
    return welcomePageDocument;
  }

  if (value.version !== 1 || !isPageNode(value.root) || value.root.type !== "section") {
    return welcomePageDocument;
  }

  const document = value as PageDocument;

  return {
    ...document,
    root: normalizeContainerNames(document.root, true),
  };
}

function normalizeContainerNames(node: SectionNode, isRoot: true): SectionNode;
function normalizeContainerNames(node: PageNode, isRoot?: boolean): PageNode;
function normalizeContainerNames(node: PageNode, isRoot = false): PageNode {
  if (node.type === "heading") {
    return {
      ...node,
      props: {
        text: node.props.text,
        ...normalizeTypographyProps(node.props, "2rem", "700"),
      },
    };
  }

  if (node.type === "section") {
    return {
      ...node,
      props: {
        name: node.props.name || (isRoot ? "Main" : "Section"),
        width: isLayoutSize(node.props.width) ? node.props.width : "100%",
        height: isLayoutSize(node.props.height) ? node.props.height : "auto",
        ...normalizeBorderProps(node.props),
        ...normalizeSpacingProps(node.props),
      },
      children: node.children.map((child) => normalizeContainerNames(child)),
    };
  }

  if (node.type === "container") {
    return {
      ...node,
      props: {
        name: node.props.name || "Container",
        width: isLayoutSize(node.props.width) ? node.props.width : "100%",
        height: isLayoutSize(node.props.height) ? node.props.height : "auto",
        ...normalizeBorderProps(node.props),
        ...normalizeSpacingProps(node.props),
      },
      children: node.children.map((child) => normalizeContainerNames(child)),
    };
  }

  if (node.type === "row" || node.type === "column") {
    return {
      ...node,
      props: {
        name: node.props.name || (node.type === "row" ? "Row" : "Column"),
        alignItems: isFlexAlignItems(node.props.alignItems) ? node.props.alignItems : "stretch",
        justifyContent: isFlexJustifyContent(node.props.justifyContent)
          ? node.props.justifyContent
          : "start",
        ...normalizeBorderProps(node.props),
        ...normalizeSpacingProps(node.props, "1rem"),
      },
      children: node.children.map((child) => normalizeContainerNames(child)),
    };
  }

  if (node.type === "paragraph") {
    return {
      ...node,
      props: {
        text: node.props.text,
        ...normalizeTypographyProps(node.props, "1rem", "400"),
      },
    };
  }

  if (node.type === "image") {
    return {
      ...node,
      props: {
        src: isLayoutSize(node.props.src) ? node.props.src : "/next.svg",
        alt: typeof node.props.alt === "string" ? node.props.alt : "",
        width: isImageSize(node.props.width) ? node.props.width : 640,
        height: isImageSize(node.props.height) ? node.props.height : 360,
        objectFit: isObjectFit(node.props.objectFit) ? node.props.objectFit : "cover",
        ...normalizeBorderProps(node.props),
      },
    };
  }

  if (node.type === "video") {
    return {
      ...node,
      props: {
        src: typeof node.props.src === "string" ? node.props.src : "",
        width: isLayoutSize(node.props.width) ? node.props.width : "40rem",
        height: isLayoutSize(node.props.height) ? node.props.height : "22.5rem",
        controls: typeof node.props.controls === "boolean" ? node.props.controls : true,
        autoplay: typeof node.props.autoplay === "boolean" ? node.props.autoplay : false,
        loop: typeof node.props.loop === "boolean" ? node.props.loop : false,
        muted: typeof node.props.muted === "boolean" ? node.props.muted : false,
        ...normalizeBorderProps(node.props),
      },
    };
  }

  if (node.type === "gallery") {
    return {
      ...node,
      props: {
        images: normalizeGalleryImages(node.props.images),
        width: isLayoutSize(node.props.width) ? node.props.width : "100%",
        height: isLayoutSize(node.props.height) ? node.props.height : "24rem",
        objectFit: isObjectFit(node.props.objectFit) ? node.props.objectFit : "cover",
        autoplay: typeof node.props.autoplay === "boolean" ? node.props.autoplay : false,
        interval: isPositiveNumber(node.props.interval) ? node.props.interval : 5,
        showArrows: typeof node.props.showArrows === "boolean" ? node.props.showArrows : true,
        showDots: typeof node.props.showDots === "boolean" ? node.props.showDots : true,
        ...normalizeBorderProps(node.props),
      },
    };
  }

  if (node.type === "form") {
    return {
      ...node,
      props: {
        formId: isPositiveNumber(node.props.formId) ? node.props.formId : null,
      },
    };
  }

  return {
    ...node,
    props: {
      text: node.props.text,
      href: typeof node.props.href === "string" ? node.props.href : "#",
      backgroundColor: isHexColor(node.props.backgroundColor) ? node.props.backgroundColor : "#111111",
      hoverColor: isHexColor(node.props.hoverColor) ? node.props.hoverColor : "#ffffff",
      hoverBackgroundColor: isHexColor(node.props.hoverBackgroundColor)
        ? node.props.hoverBackgroundColor
        : "#333333",
      ...normalizeTypographyProps(node.props, "1rem", "600"),
    },
  };
}

function isPageNode(value: unknown): value is PageNode {
  if (!isRecord(value) || typeof value.id !== "string") {
    return false;
  }

  if (value.type === "heading") {
    return isRecord(value.props) &&
      typeof value.props.text === "string";
  }

  if (value.type === "paragraph" || value.type === "button") {
    return isRecord(value.props) && typeof value.props.text === "string";
  }

  if (value.type === "image") {
    return isRecord(value.props);
  }

  if (value.type === "video") {
    return isRecord(value.props);
  }

  if (value.type === "gallery") {
    return isRecord(value.props);
  }

  if (value.type === "form") {
    return isRecord(value.props);
  }

  if (value.type === "section") {
    return isRecord(value.props) &&
      (typeof value.props.name === "string" || value.props.name === undefined) &&
      (isLayoutSize(value.props.width) || value.props.width === undefined) &&
      (isLayoutSize(value.props.height) || value.props.height === undefined) &&
      Array.isArray(value.children) &&
      value.children.every(isPageNode);
  }

  if (value.type === "container") {
    return isRecord(value.props) &&
      typeof value.props.name === "string" &&
      (isLayoutSize(value.props.width) || value.props.width === undefined) &&
      (isLayoutSize(value.props.height) || value.props.height === undefined) &&
      Array.isArray(value.children) &&
      value.children.every(isPageNode);
  }

  if (value.type === "row" || value.type === "column") {
    return isRecord(value.props) &&
      typeof value.props.name === "string" &&
      (isFlexAlignItems(value.props.alignItems) || value.props.alignItems === undefined) &&
      (isFlexJustifyContent(value.props.justifyContent) || value.props.justifyContent === undefined) &&
      Array.isArray(value.children) &&
      value.children.every(isPageNode);
  }

  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLayoutSize(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isImageSize(value: unknown): value is ImageSize {
  if (isPositiveNumber(value)) {
    return true;
  }

  if (typeof value !== "string") {
    return false;
  }

  const percent = Number(value.trim().replace(/%$/, ""));
  return value.trim().endsWith("%") && Number.isFinite(percent) && percent > 0;
}

function normalizeGalleryImages(value: unknown): GalleryImage[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isRecord).map((image) => ({
    id: typeof image.id === "string" && image.id ? image.id : `gallery-image-${crypto.randomUUID()}`,
    src: typeof image.src === "string" && image.src ? image.src : "/next.svg",
    alt: typeof image.alt === "string" ? image.alt : "",
  }));
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

function isTextAlign(value: unknown): value is TextAlign {
  return value === "left" || value === "center" || value === "right";
}

function isObjectFit(value: unknown): value is ObjectFit {
  return value === "contain" || value === "cover" || value === "fill";
}

function defaultBorderProps(): BorderProps {
  return {
    borderWidth: "0rem",
    borderColor: "#000000",
    borderRadius: "0rem",
  };
}

function defaultSpacingProps(defaultGap = "0rem"): SpacingProps {
  return {
    padding: "0rem",
    margin: "0rem",
    gap: defaultGap,
  };
}

function defaultTypographyProps(fontSize: string, fontWeight: string): TypographyProps {
  return {
    ...defaultBorderProps(),
    fontSize,
    fontWeight,
    textAlign: "left",
    color: "#111111",
  };
}

function normalizeBorderProps(value: Record<string, unknown>): BorderProps {
  return {
    borderWidth: isLayoutSize(value.borderWidth) ? value.borderWidth : "0rem",
    borderColor: isHexColor(value.borderColor) ? value.borderColor : "#000000",
    borderRadius: isLayoutSize(value.borderRadius) ? value.borderRadius : "0rem",
  };
}

function normalizeSpacingProps(value: Record<string, unknown>, defaultGap = "0rem"): SpacingProps {
  return {
    padding: isLayoutSize(value.padding) ? value.padding : "0rem",
    margin: isLayoutSize(value.margin) ? value.margin : "0rem",
    gap: isLayoutSize(value.gap) ? value.gap : defaultGap,
  };
}

function normalizeTypographyProps(
  value: Record<string, unknown>,
  fontSize: string,
  fontWeight: string,
): TypographyProps {
  return {
    ...normalizeBorderProps(value),
    fontSize: isLayoutSize(value.fontSize) ? value.fontSize : fontSize,
    fontWeight: isLayoutSize(value.fontWeight) ? value.fontWeight : fontWeight,
    textAlign: isTextAlign(value.textAlign) ? value.textAlign : "left",
    color: isHexColor(value.color) ? value.color : "#111111",
  };
}

function isFlexAlignItems(value: unknown): value is FlexAlignItems {
  return value === "start" || value === "center" || value === "end" || value === "stretch";
}

function isFlexJustifyContent(value: unknown): value is FlexJustifyContent {
  return value === "start" ||
    value === "center" ||
    value === "end" ||
    value === "between" ||
    value === "around";
}
