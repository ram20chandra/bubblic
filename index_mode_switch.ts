import { IInputs, IOutputs } from "./generated/ManifestTypes";

// userSettings.languageId for French (France)
const LANG_FR = 1036;

// where the message comes from
// 1 = typed values only, 2 = guidance table only, 3 = both (typed text wins, table is the fallback)
// when this is changed, comment / uncomment the matching blocks in ControlManifest.Input.xml too
const SOURCE_MODE: 1 | 2 | 3 = 1;
const SVG_NS = "http://www.w3.org/2000/svg";

// Fluent UI System Icons (MIT, microsoft/fluentui-system-icons), 16px filled
const ICON_INFO =
    "M8 1C11.866 1 15 4.13401 15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1ZM8.00001 6.24907C8.41369 6.24907 8.74905 5.91371 8.74905 5.50003C8.74905 5.08635 8.41369 4.751 8.00001 4.751C7.58633 4.751 7.25098 5.08635 7.25098 5.50003C7.25098 5.91371 7.58633 6.24907 8.00001 6.24907ZM8.5 7.5C8.5 7.22386 8.27614 7 8 7C7.72386 7 7.5 7.22386 7.5 7.5V10.5C7.5 10.7761 7.72386 11 8 11C8.27614 11 8.5 10.7761 8.5 10.5V7.5Z";
const ICON_WARNING =
    "M5.82033 2.27536C6.77589 0.574979 9.22434 0.574782 10.1797 2.27536L14.6758 10.2793C15.6118 11.9456 14.4073 14.0036 12.4961 14.0039H3.50294C1.59177 14.0036 0.388133 11.9456 1.32422 10.2793L5.82033 2.27536ZM8.00003 9.49998C7.58589 9.49998 7.25015 9.83588 7.25002 10.25C7.25002 10.6642 7.58581 11 8.00003 11C8.41403 10.9997 8.75003 10.664 8.75003 10.25C8.7499 9.83603 8.41395 9.50023 8.00003 9.49998ZM8.00003 4.99997C7.72396 4.99997 7.50015 5.22394 7.50002 5.49997V7.99998C7.50002 8.27612 7.72388 8.49998 8.00003 8.49998C8.27596 8.49973 8.50003 8.27597 8.50003 7.99998V5.49997C8.4999 5.22409 8.27588 5.00022 8.00003 4.99997Z";
const ICON_ERROR =
    "M8 1C11.866 1 15 4.13401 15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1ZM8 10C7.58579 10 7.25 10.3358 7.25 10.75C7.25 11.1642 7.58579 11.5 8 11.5C8.41421 11.5 8.75 11.1642 8.75 10.75C8.75 10.3358 8.41421 10 8 10ZM8 4.5C7.72386 4.5 7.5 4.72386 7.5 5V8.5L7.50781 8.58984C7.55015 8.82309 7.75454 9 8 9C8.27614 9 8.5 8.77614 8.5 8.5V5L8.49219 4.91016C8.44985 4.67691 8.24546 4.5 8 4.5Z";

type BoxType = "info" | "note" | "warning" | "error";

// manifest enum values -> type
const TYPE_BY_VALUE: { [key: string]: BoxType } = {
    "0": "info",
    "1": "note",
    "2": "warning",
    "3": "error"
};

// preset headers, [english, french]
const HEADERS: { [key: string]: [string, string] } = {
    "0": ["Instructions", "Instructions"],
    "1": ["Note", "Remarque"],
    "2": ["Important", "Important"],
    "3": ["Tip", "Conseil"],
    "4": ["Warning", "Avertissement"],
    "5": ["Error", "Erreur"]
};

const ICON_BY_TYPE: { [key in BoxType]: string } = {
    info: ICON_INFO,
    note: ICON_INFO,
    warning: ICON_WARNING,
    error: ICON_ERROR
};

// table and column names, all come from the control properties
interface Columns {
    table: string;
    key: string;
    textEn: string;
    textFr: string;
    titleEn: string;
    titleFr: string;
}

interface Message {
    textEn: string;
    textFr: string;
    titleEn: string;
    titleFr: string;
}

// messages already fetched, so each key is only read once per page load
const cache: { [key: string]: Message } = {};

let instanceCount = 0;

export class InformationBanner implements ComponentFramework.StandardControl<IInputs, IOutputs> {
    private banner: HTMLDivElement;
    private iconEl: HTMLSpanElement;
    private iconPath: SVGPathElement;
    private titleEl: HTMLDivElement;
    private bodyEl: HTMLDivElement;
    private titleId: string;

    private lastContext: ComponentFramework.Context<IInputs>;
    private loadedKey = "";
    private requestId = 0;
    private message: Message | null = null;

    public init(
        context: ComponentFramework.Context<IInputs>,
        notifyOutputChanged: () => void,
        state: ComponentFramework.Dictionary,
        container: HTMLDivElement
    ): void {
        instanceCount++;
        this.titleId = "impleo-banner-title-" + instanceCount;

        this.banner = document.createElement("div");
        this.banner.className = "impleo-banner";
        this.banner.setAttribute("role", "note");
        this.banner.hidden = true;

        this.iconEl = this.buildIcon();

        const content = document.createElement("div");
        content.className = "impleo-banner__content";

        this.titleEl = document.createElement("div");
        this.titleEl.className = "impleo-banner__title";
        this.titleEl.id = this.titleId;
        this.titleEl.hidden = true;

        this.bodyEl = document.createElement("div");
        this.bodyEl.className = "impleo-banner__body";

        content.appendChild(this.titleEl);
        content.appendChild(this.bodyEl);
        this.banner.appendChild(this.iconEl);
        this.banner.appendChild(content);
        container.appendChild(this.banner);
    }

    public updateView(context: ComponentFramework.Context<IInputs>): void {
        this.lastContext = context;

        const p = context.parameters;

        // properties of the block that is commented out in the manifest do not exist, so read them loosely
        const raw = (name: string): string => {
            const prop = (p as any)[name];
            return prop && prop.raw ? String(prop.raw).trim() : "";
        };

        if (SOURCE_MODE !== 2) {
            const typed: Message = {
                textEn: raw("messageEn"),
                textFr: raw("messageFr"),
                titleEn: raw("titleEn"),
                titleFr: raw("titleFr")
            };
            if (SOURCE_MODE === 1 || typed.textEn !== "") {
                this.message = typed;
                this.render();
                return;
            }
        }

        const key = raw("messageKey");
        const cols: Columns = {
            table: raw("tableName"),
            key: raw("keyColumn"),
            textEn: raw("textEnColumn"),
            textFr: raw("textFrColumn"),
            titleEn: raw("titleEnColumn"),
            titleFr: raw("titleFrColumn")
        };
        const cacheKey = [cols.table, cols.key, cols.textEn, cols.textFr, cols.titleEn, cols.titleFr, key].join("|");

        // only go to the server when the key or the table setup changed
        if (cacheKey !== this.loadedKey) {
            this.loadedKey = cacheKey;
            this.message = cache[cacheKey] || null;
            const configured = cols.table !== "" && cols.key !== "" && cols.textEn !== "";
            if (key && configured && !this.message) {
                this.load(context, cols, key, cacheKey);
            }
        }

        this.render();
    }

    public getOutputs(): IOutputs {
        return {};
    }

    public destroy(): void {
        // nothing to clean up
    }

    private load(
        context: ComponentFramework.Context<IInputs>,
        cols: Columns,
        key: string,
        cacheKey: string
    ): void {
        const id = ++this.requestId;
        const safeKey = encodeURIComponent(key.replace(/'/g, "''"));

        // optional columns are only selected when a name was given
        const select = [cols.textEn, cols.textFr, cols.titleEn, cols.titleFr].filter((c) => c !== "");
        const query =
            "?$select=" + select.join(",") +
            "&$filter=" + cols.key + " eq '" + safeKey + "' and statecode eq 0" +
            "&$top=1";

        // the test harness does not support this call and throws, so guard it
        let request: Promise<ComponentFramework.WebApi.RetrieveMultipleResponse>;
        try {
            request = context.webAPI.retrieveMultipleRecords(cols.table, query);
        } catch (error) {
            console.warn("InformationBanner: could not read guidance message", error);
            return;
        }

        request.then(
            (result) => {
                const rec = result.entities[0];
                if (!rec) {
                    console.warn("InformationBanner: no guidance message found for key '" + key + "'");
                    return;
                }
                const msg: Message = {
                    textEn: rec[cols.textEn] || "",
                    textFr: cols.textFr ? rec[cols.textFr] || "" : "",
                    titleEn: cols.titleEn ? rec[cols.titleEn] || "" : "",
                    titleFr: cols.titleFr ? rec[cols.titleFr] || "" : ""
                };
                cache[cacheKey] = msg;

                // ignore the answer if the key changed while waiting
                if (id !== this.requestId) {
                    return;
                }
                this.message = msg;
                this.render();
            },
            (error) => {
                console.warn("InformationBanner: could not read guidance message", error);
            }
        );
    }

    private render(): void {
        const context = this.lastContext;
        const p = context.parameters;
        const isFrench = context.userSettings.languageId === LANG_FR;
        const msg = this.message;

        const textEn = msg ? msg.textEn : "";
        const textFr = msg ? msg.textFr : "";
        const titleEn = msg ? msg.titleEn : "";
        const titleFr = msg ? msg.titleFr : "";

        const text = isFrench && textFr.trim() !== "" ? textFr : textEn;
        let title = isFrench && titleFr.trim() !== "" ? titleFr : titleEn;

        // no title in the data -> use the preset header if one is picked
        if (title.trim() === "") {
            const preset = HEADERS[p.header.raw || ""];
            if (preset) {
                title = isFrench ? preset[1] : preset[0];
            }
        }

        // nothing to show, still loading, or the field is hidden by the form
        if (!context.mode.isVisible || text.trim() === "") {
            this.banner.hidden = true;
            return;
        }

        // blank type -> plain blue banner, no icon
        const rawType: string | null = p.boxType.raw;
        const hasType = rawType !== null && rawType !== undefined && rawType !== "";
        const type = (hasType && TYPE_BY_VALUE[rawType as string]) || "info";
        this.banner.classList.remove("impleo-banner--note", "impleo-banner--warning", "impleo-banner--error");
        if (type !== "info") {
            this.banner.classList.add("impleo-banner--" + type);
        }
        this.iconPath.setAttribute("d", ICON_BY_TYPE[type]);

        const showIcon: string | null = p.showIcon.raw;
        this.iconEl.hidden = !hasType || showIcon === "1" || showIcon === "no";

        // textContent only, never innerHTML
        this.bodyEl.textContent = text;

        if (title.trim() !== "") {
            this.titleEl.textContent = title;
            this.titleEl.hidden = false;
            this.banner.setAttribute("aria-labelledby", this.titleId);
        } else {
            this.titleEl.textContent = "";
            this.titleEl.hidden = true;
            this.banner.removeAttribute("aria-labelledby");
        }

        this.banner.hidden = false;
    }

    private buildIcon(): HTMLSpanElement {
        const wrap = document.createElement("span");
        wrap.className = "impleo-banner__icon";
        wrap.setAttribute("aria-hidden", "true");

        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("viewBox", "0 0 16 16");
        svg.setAttribute("width", "16");
        svg.setAttribute("height", "16");
        svg.setAttribute("focusable", "false");

        this.iconPath = document.createElementNS(SVG_NS, "path");
        this.iconPath.setAttribute("d", ICON_INFO);
        this.iconPath.setAttribute("fill", "currentColor");

        svg.appendChild(this.iconPath);
        wrap.appendChild(svg);
        return wrap;
    }
}
