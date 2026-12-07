require([
    "esri/Map",
    "esri/Basemap",
    "esri/views/MapView",
    "esri/layers/FeatureLayer",
    "esri/layers/OpenStreetMapLayer",
    "esri/layers/GraphicsLayer",
    "esri/Graphic",
    "esri/widgets/Search",
    "esri/geometry/Extent",
    "esri/geometry/Point",
    "esri/geometry/geometryEngine"
], function (
    Map,
    Basemap,
    MapView,
    FeatureLayer,
    OpenStreetMapLayer,
    GraphicsLayer,
    Graphic,
    Search,
    Extent,
    Point,
    geometryEngine
) {

    // =====================================================
    // SETTINGS
    // =====================================================

    const FACILITIES_URL =
        "https://services-eu1.arcgis.com/z1y55jruXrgzzpdi/arcgis/rest/services/Sport_Ireland_Facilities_Mapping/FeatureServer/0";

    const SUGGEST_CHANGES_URL = "";

    const PRIVATE_RESIDENCE_WHERE =
        "(Owner NOT IN ('Private', 'Private Residence') OR Owner IS NULL)";

    const IRELAND_CENTER = [-8, 53.4];
    const IRELAND_ZOOM = 7;

    const CLICK_TOLERANCE_PIXELS = 14;
    const OSM_OPACITY = 0.45;

    const CATCHMENT_RADII = [1, 2, 4, 8];

    const LIVE_FOCUS_DELAY = 150;
    const LIVE_LIST_DELAY = 350;

    const COVERAGE_MIN_ZOOM = 9;
    const COVERAGE_LIMIT = 700;

    const LIST_PAGE_SIZE = 25;

    // =====================================================
    // SPORT ICON SETTINGS
    // =====================================================

    const SPORT_ICON_MIN_ZOOM = 6;
    const SPORT_ICON_MAX_SIZE = 46;
    const SPORT_ICON_MIN_SIZE = 12;
    const SPORT_ICON_POLYGON_RATIO = 0.80;

    const sportIcons = {

        "Gaelic Games": [
            "gaa.png",
            "gaelic_f.png"
        ],

        "Soccer": [
            "soccer.png",
            "soccer_f.png"
        ],

        "Rugby": [
            "rugby.png",
            "rugby_f.png"
        ],

        "Cycling": [
            "cycling.png",
            "cycling_f.png"
        ],

        "Running": [
            "running.png",
            "running_f.png"
        ],

        "Swimming Indoor": [
            "swimming.png"
        ],

        "Swimming Outdoor": [
            "swimming.png"
        ],

        "Golf": [
            "golf.png"
        ],

        "Boxing": [
            "combat_sports.png"
        ],

        "Combat Sports": [
            "combat_sports.png"
        ],

        "Gym": [
            "personal_exercise.png"
        ],

        "Personal Exercise": [
            "personal_exercise.png"
        ],

        "Tennis": [
            "racket_sports.png"
        ],

        "Badminton": [
            "racket_sports.png"
        ],

        "Padel": [
            "racket_sports.png"
        ],

        "Racket Sports": [
            "racket_sports.png"
        ],

        "Pilates": [
            "pilates.png",
            "pilates_f.png"
        ],

        "Dancing": [
            "dancing.png"
        ]

    };

    // =====================================================
    // MAIN SPORTS
    // =====================================================

    const mainSports = [

        { value: "Gaelic Games", label: "Gaelic Games" },
        { value: "Soccer", label: "Soccer" },
        { value: "Golf", label: "Golf" },
        { value: "Tennis", label: "Tennis" },
        { value: "Basketball", label: "Basketball" },
        { value: "Athletics", label: "Athletics" },
        { value: "Hockey", label: "Hockey" },
        { value: "Cricket", label: "Cricket" },
        { value: "Sports Hall", label: "Sports Halls" },
        { value: "Swimming Indoor", label: "Swimming Indoor" }

    ];

    const sportColours = {

        "Gaelic Games": [0, 176, 80],
        "Soccer": [25, 110, 235],
        "Golf": [120, 145, 95],
        "Tennis": [235, 205, 0],
        "Basketball": [255, 145, 20],
        "Athletics": [145, 65, 205],
        "Hockey": [55, 65, 175],
        "Cricket": [185, 90, 165],
        "Sports Hall": [105, 105, 140],
        "Swimming Indoor": [255, 20, 147],
        "Swimming Outdoor": [255, 80, 180],
        "Rugby": [230, 65, 55],
        "Equestrian": [145, 125, 105],
        "Badminton": [220, 95, 155],
        "Boxing": [185, 75, 55],
        "Cycling": [55, 155, 125],
        "Gym": [105, 105, 105],
        "Gymnastics": [170, 100, 195],
        "Rowing": [55, 125, 175],
        "Sailing": [45, 145, 185],
        "Padel": [230, 165, 30],
        "5-a-side": [70, 155, 230],
        "Pitch and Putt": [130, 140, 120],
        "Canoe/Kayak": [100, 130, 135],
        "GAA Handball": [115, 115, 115],
        "Multiple": [145, 95, 165],
        "Other": [145, 145, 145]

    };

    const breakdownColours = [

        [0, 132, 150],
        [235, 132, 30],
        [85, 115, 185],
        [170, 85, 165],
        [55, 155, 125],
        [210, 85, 70],
        [125, 145, 75],
        [105, 105, 145],
        [225, 165, 45],
        [75, 145, 175]

    ];

    // =====================================================
    // HELPERS
    // =====================================================

    const $ = id => document.getElementById(id);

    function text(id, value) {

        const element = $(id);

        if (element) {
            element.textContent = value;
        }

    }

    function hide(id, hidden = true) {

        const element = $(id);

        if (element) {
            element.classList.toggle("hidden", hidden);
        }

    }

    function num(value) {

        return Number(value).toLocaleString("en-IE");

    }

    function escapeSql(value) {

        return String(value).replace(/'/g, "''");

    }

    function escapeHtml(value) {

        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    }

    function cleanValue(value) {

        if (
            value === null ||
            value === undefined ||
            String(value).trim() === "" ||
            String(value).toUpperCase() === "NULL"
        ) {

            return "Not recorded";

        }

        return String(value);

    }

    function displaySportName(sport) {

        return sport === "Sports Hall"
            ? "Sports Halls"
            : cleanValue(sport);

    }

    function titleCase(value) {

        const result = cleanValue(value);

        if (result === "Not recorded") {
            return result;
        }

        return result
            .toLowerCase()
            .replace(/\b\w/g, letter => letter.toUpperCase());

    }

    function formatFloodlights(value) {

        if (value === "Floodlights") {
            return "Yes";
        }

        if (value === "No Floodlights") {
            return "No";
        }

        return cleanValue(value);

    }

    function formatDimension(value) {

        if (
            value === null ||
            value === undefined ||
            String(value).trim() === ""
        ) {

            return "Not recorded";

        }

        const n = Number(value);

        if (!Number.isFinite(n)) {
            return "Not recorded";
        }

        return n.toLocaleString("en-IE", {
            maximumFractionDigits: 1
        }) + " m";

    }

    function formatQuality(value) {

        const labels = {

            1: "Poor",
            2: "Good / Satisfactory",
            3: "Excellent"

        };

        return labels[value] || cleanValue(value);

    }

    function formatArea(value) {

        if (
            value === null ||
            value === undefined ||
            String(value).trim() === ""
        ) {

            return "Not recorded";

        }

        const n = Number(value);

        if (!Number.isFinite(n)) {
            return "Not recorded";
        }

        if (n >= 10000) {

            return (n / 10000).toLocaleString("en-IE", {
                maximumFractionDigits: 2
            }) + " ha";

        }

        return Math.round(n).toLocaleString("en-IE") + " m²";

    }

    function facilityName(a) {

        const name = cleanValue(a.Owner_Name);

        return name === "Not recorded"
            ? `${displaySportName(a.Sport)} - ${cleanValue(a.Infrastructure_Type)}`
            : name;

    }

    function getGeometryCentre(geometry) {

        if (!geometry) {
            return null;
        }

        if (geometry.centroid) {
            return geometry.centroid;
        }

        return geometry.extent
            ? geometry.extent.center
            : null;

    }

    function deduplicateFeatures(features) {

        const ids = new Set();

        return features.filter(feature => {

            const id = feature.attributes.OBJECTID;

            if (ids.has(id)) {
                return false;
            }

            ids.add(id);

            return true;

        });

    }

    function countByField(features, field) {

        const counts = Object.create(null);

        features.forEach(feature => {

            const value =
                cleanValue(feature.attributes[field]);

            counts[value] =
                (counts[value] || 0) + 1;

        });

        return counts;

    }

    function getPolygonArea(geometry) {

        try {

            return Math.abs(
                geometryEngine.geodesicArea(
                    geometry,
                    "square-meters"
                )
            );

        } catch {

            return Infinity;

        }

    }

    function createSvg(type) {

        return document.createElementNS(
            "http://www.w3.org/2000/svg",
            type
        );

    }

    // =====================================================
    // RENDERER
    // =====================================================

    const rendererInfos =
        Object.entries(sportColours).map(([sport, colour]) => {

            const pool =
                sport === "Swimming Indoor" ||
                sport === "Swimming Outdoor";

            return {

                value: sport,

                symbol: {

                    type: "simple-fill",

                    color: [
                        ...colour,
                        pool ? 0.72 : 0.44
                    ],

                    outline: {

                        color: [...colour, 1],

                        width: pool ? 5 : 2

                    }

                }

            };

        });

    // =====================================================
    // GRAPHICS LAYERS
    // =====================================================

    const coverageLayer = new GraphicsLayer();

    const sportIconLayer = new GraphicsLayer({

        title: "Sport icons",

        opacity: 1

    });

    const analysisLayer = new GraphicsLayer();

    const selectionGraphicsLayer =
        new GraphicsLayer({

            title: "Selected facilities"

        });

    // =====================================================
    // FACILITIES LAYER
    // =====================================================

    const facilitiesLayer = new FeatureLayer({

        url: FACILITIES_URL,

        definitionExpression: PRIVATE_RESIDENCE_WHERE,

        outFields: [

            "OBJECTID",
            "Sport",
            "Infrastructure_Type",
            "Surface",
            "Floodlights",
            "Owner",
            "Facility_Size",
            "Owner_Name",
            "Quality",
            "Local_Authority",
            "LEA",
            "Multi_Use",
            "Area_msq",
            "Pool_Length",
            "Pool_Breadth"

        ],

        popupEnabled: false,

        renderer: {

            type: "unique-value",

            field: "Sport",

            uniqueValueInfos: rendererInfos,

            defaultSymbol: {

                type: "simple-fill",

                color: [145, 145, 145, 0.27],

                outline: {

                    color: [100, 100, 100, 1],

                    width: 1.5

                }

            }

        }

    });

    // =====================================================
    // MAP
    // =====================================================

    const osm = new OpenStreetMapLayer({

        opacity: OSM_OPACITY

    });

    const map = new Map({

        basemap: new Basemap({

            baseLayers: [osm]

        }),

        layers: [

            coverageLayer,
            facilitiesLayer,
            sportIconLayer,
            analysisLayer,
            selectionGraphicsLayer

        ]

    });

    const view = new MapView({

        container: "viewDiv",

        map: map,

        center: IRELAND_CENTER,

        zoom: IRELAND_ZOOM,

        constraints: {

            minZoom: 6

        }

    });

    const search = new Search({

        view: view,

        locationEnabled: false

    });

    view.ui.add(search, "top-right");

    // =====================================================
    // STATE
    // =====================================================

    let facilitiesLayerView = null;

    let selectedGraphics = [];
    let selectedIndex = 0;
    let selectedGraphic = null;
    let highlightHandle = null;

    let analysisMode = "normal";

    let lastCatchmentPoint = null;
    let catchmentRequestId = 0;

    let lensRadiusKm = 2;
    let lensRequestId = 0;
    let lensRefreshTimer = null;
    let lastFocusFeatures = [];

    let coverageSport = "";
    let coverageRadiusKm = 1;
    let coverageRequestId = 0;

    let sportIconRequestId = 0;

    let allSportValues = [];

    let selectionRequestId = 0;
    let countRequestId = 0;

    // Live list state

    let listOpen = false;
    let listPage = 0;
    let listCount = 0;
    let listLoading = false;

    let listSeq = 0;
    let listPageSeq = 0;
    let listSelectionSeq = 0;

    let listExtent = null;
    let listWhere = "";
    let listKey = "";
    let listTimer = null;

    const iconCache = new globalThis.Map();

    const listFields = [

        "OBJECTID",
        "Owner_Name",
        "Sport",
        "Infrastructure_Type",
        "Owner",
        "Local_Authority",
        "Surface",
        "Floodlights"

    ];

    const mobileQuery =
        window.matchMedia("(max-width: 900px)");

    const filterPanel =
        document.querySelector(".filter-panel");

    const detailsPanel =
        document.querySelector(".details-panel");

    // =====================================================
    // QUERY HELPER
    // =====================================================

    function makeQuery(
        geometry,
        where,
        outFields,
        returnGeometry = true
    ) {

        const query = facilitiesLayer.createQuery();

        query.where = where;

        if (geometry) {

            query.geometry = geometry;

            query.spatialRelationship = "intersects";

        }

        query.outFields = outFields;

        query.returnGeometry = returnGeometry;

        query.outSpatialReference = view.spatialReference;

        return query;

    }

    // =====================================================
    // ADD LIVE LIST CSS
    //
    // This allows the existing style.css to remain unchanged.
    // =====================================================

    function installLiveListStyles() {

        const style = document.createElement("style");

        style.id = "liveListStyles";

        style.textContent = `

            .details-panel .list-panel {

                position: relative;
                inset: auto;
                z-index: auto;
                overflow: visible;
                background: white;
                padding: 14px;

            }

            .details-panel.list-active #emptyState,
            .details-panel.list-active #facilityDetails,
            .details-panel.list-active #analysisDetails {

                display: none !important;

            }

            .details-panel .list-panel h2 {

                font-size: 19px;
                color: #00664f;
                margin: 0 0 8px;

            }

            .details-panel .list-panel p {

                font-size: 13px;
                line-height: 1.5;

            }

            #listStatus {

                padding: 12px;
                background: #eaf5ef;
                border: 1px solid #c5dfd3;
                border-radius: 8px;
                color: #005d47;
                font-weight: 700;

            }

            .details-panel .list-navigation {

                display: flex;
                flex-wrap: wrap;
                gap: 5px;
                margin: 12px 0;

            }

            .details-panel .list-navigation button {

                min-height: 36px;
                padding: 6px 9px;
                font-size: 12px;

            }

            .details-panel .facility-list {

                display: grid;
                gap: 10px;
                padding: 0;
                margin: 0;
                list-style: none;

            }

            .details-panel .facility-list li {

                padding: 12px;
                border: 1px solid #c9ded4;
                border-radius: 8px;
                background: #fbfdfc;

            }

            .details-panel .facility-list h3 {

                font-size: 16px;
                line-height: 1.3;
                color: #172b23;
                margin: 0 0 10px;
                overflow-wrap: anywhere;

            }

            .details-panel .facility-list dl {

                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 8px;
                margin: 0 0 12px;
                font-size: 12px;

            }

            .details-panel .facility-list dt {

                font-weight: 700;
                color: #40524a;

            }

            .details-panel .facility-list dd {

                margin: 3px 0 0;
                color: #151515;
                overflow-wrap: anywhere;

            }

            .list-sport-label {

                display: inline-block;
                margin-bottom: 10px;
                padding: 5px 9px;
                border-radius: 5px;
                background: #e7f2eb;
                color: #005d47;
                font-weight: 700;
                font-size: 12px;

            }

            .details-panel .row-actions {

                display: flex;
                flex-wrap: wrap;
                gap: 6px;

            }

            .details-panel .row-actions button {

                flex: 1;
                min-height: 38px;
                padding: 7px;
                border: 1px solid #79a99a;
                border-radius: 6px;
                background: white;
                color: #005d47;
                font-size: 12px;
                font-weight: 700;

            }

            .details-panel .row-actions button:hover {

                background: #e7f2eb;

            }

            .details-panel .pagination {

                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                margin: 14px 0;

            }

            .details-panel .pagination button {

                font-size: 11px;
                padding: 7px;

            }

            #listResults[aria-busy="true"] {

                opacity: 0.55;

            }

            #listResults[aria-busy="true"] button {

                cursor: wait;

            }

            .map-surface {

                visibility: visible;
                pointer-events: auto;

            }

            @media (max-width: 900px) {

                .details-panel.list-active {

                    max-height: 50dvh;

                }

                .details-panel .list-panel {

                    padding: 12px;

                }

                .details-panel .row-actions button {

                    min-height: 44px;

                }

            }

        `;

        document.head.appendChild(style);

    }

    // =====================================================
    // INITIALISE
    // =====================================================

    view.when(async function () {

        await facilitiesLayer.load();

        facilitiesLayerView =
            await view.whenLayerView(facilitiesLayer);

        installLiveListStyles();

        buildSportFilters();

        buildDomainFilter(
            "Owner",
            $("ownerFilters"),
            "owner-filter"
        );

        buildDomainFilter(
            "Surface",
            $("surfaceFilters"),
            "surface-filter"
        );

        buildDomainFilter(
            "Floodlights",
            $("floodlightFilters"),
            "floodlight-filter"
        );

        buildLegend();

        buildCoverageSportList();

        setupDropdowns();

        setupControls();

        setupMobilePanels();

        setupListControls();

        setupMapWatchers();

        await updateResultCount();

        refreshSportIcons();

    }).catch(error => {

        console.error("INITIALISATION ERROR:", error);

        text(
            "resultCount",
            "Unable to initialise facilities"
        );

    });

    // =====================================================
    // FILTERS
    // =====================================================

    function getField(name) {

        return facilitiesLayer.fields.find(
            field => field.name === name
        );

    }

    function buildSportFilters() {

        const field = getField("Sport");

        if (!field || !field.domain) {
            return;
        }

        allSportValues =
            field.domain.codedValues.map(item => ({

                code: item.code,

                name: item.name

            }));

        const mainValues =
            mainSports.map(item => item.value);

        mainSports.forEach(sport => {

            const match =
                field.domain.codedValues.find(item =>

                    item.code === sport.value ||
                    item.name === sport.value

                );

            if (match) {

                addSportCheckbox(
                    match,
                    $("mainSportFilters"),
                    sport.label
                );

            }

        });

        field.domain.codedValues

            .filter(item =>

                !mainValues.includes(item.code) &&
                !mainValues.includes(item.name)

            )

            .sort((a, b) =>
                a.name.localeCompare(b.name)
            )

            .forEach(item => {

                addSportCheckbox(
                    item,
                    $("moreSportFilters"),
                    item.name
                );

            });

    }

    function addSportCheckbox(
        item,
        container,
        labelText
    ) {

        const label =
            document.createElement("label");

        label.className = "checkbox-item";

        const checkbox =
            document.createElement("input");

        checkbox.type = "checkbox";

        checkbox.value = item.code;

        checkbox.checked = true;

        checkbox.className = "sport-filter";

        const square =
            document.createElement("span");

        square.className = "colour-square";

        square.setAttribute(
            "aria-hidden",
            "true"
        );

        const colour =
            sportColours[item.code] ||
            sportColours[item.name] ||
            [145, 145, 145];

        square.style.background =
            `rgb(${colour.join(",")})`;

        const caption =
            document.createElement("span");

        caption.textContent = labelText;

        label.append(
            checkbox,
            square,
            caption
        );

        checkbox.addEventListener(
            "change",
            applyFilters
        );

        container.appendChild(label);

    }

    function buildDomainFilter(
        fieldName,
        container,
        className
    ) {

        const field = getField(fieldName);

        if (!field || !field.domain) {
            return;
        }

        field.domain.codedValues.forEach(item => {

            if (
                fieldName === "Owner" &&
                (
                    item.code === "Private Residence" ||
                    item.name === "Private Residence" ||
                    item.code === "Private" ||
                    item.name === "Private"
                )
            ) {

                return;

            }

            const label =
                document.createElement("label");

            label.className = "checkbox-item";

            const checkbox =
                document.createElement("input");

            checkbox.type = "checkbox";

            checkbox.value = item.code;

            checkbox.checked = true;

            checkbox.className = className;

            const caption =
                document.createElement("span");

            caption.textContent = item.name;

            label.append(
                checkbox,
                caption
            );

            checkbox.addEventListener(
                "change",
                applyFilters
            );

            container.appendChild(label);

        });

    }

    function setupDropdowns() {

        const dropdowns = [

            [
                "moreSportsButton",
                "moreSportFilters",
                "moreSportsArrow"
            ],

            [
                "ownerFilterButton",
                "ownerFilters",
                "ownerFilterArrow"
            ],

            [
                "surfaceFilterButton",
                "surfaceFilters",
                "surfaceFilterArrow"
            ],

            [
                "floodlightFilterButton",
                "floodlightFilters",
                "floodlightFilterArrow"
            ]

        ];

        dropdowns.forEach(([buttonId, listId, arrowId]) => {

            const button = $(buttonId);

            const list = $(listId);

            button.setAttribute(
                "aria-controls",
                listId
            );

            button.setAttribute(
                "aria-expanded",
                String(!list.classList.contains("hidden"))
            );

            button.addEventListener("click", () => {

                const open =
                    list.classList.contains("hidden");

                list.classList.toggle(
                    "hidden",
                    !open
                );

                text(
                    arrowId,
                    open ? "▴" : "▾"
                );

                button.setAttribute(
                    "aria-expanded",
                    String(open)
                );

            });

        });

    }

    // =====================================================
    // LEGEND
    // =====================================================

    function buildLegend() {

        const legend = $("legendItems");

        legend.replaceChildren();

        mainSports.forEach(sport => {

            const row =
                document.createElement("div");

            row.className = "legend-item";

            const colourBox =
                document.createElement("span");

            colourBox.className = "legend-colour";

            const colour =
                sportColours[sport.value];

            colourBox.style.background =
                `rgb(${colour.join(",")})`;

            colourBox.setAttribute(
                "aria-hidden",
                "true"
            );

            const caption =
                document.createElement("span");

            caption.textContent = sport.label;

            row.append(
                colourBox,
                caption
            );

            legend.appendChild(row);

        });

    }

    // =====================================================
    // FILTER SQL
    // =====================================================

    function addCheckboxClause(
        clauses,
        field,
        selector
    ) {

        const all =
            document.querySelectorAll(selector);

        const checked =
            document.querySelectorAll(
                selector + ":checked"
            );

        if (
            checked.length === 0 ||
            checked.length === all.length
        ) {

            return;

        }

        const values =
            Array.from(checked).map(item =>

                "'" + escapeSql(item.value) + "'"

            );

        clauses.push(

            field +
            " IN (" +
            values.join(",") +
            ")"

        );

    }

    function buildCurrentFilterWhere() {

        const clauses = [];

        let checkedTotal = 0;

        const groups = [

            ["Sport", ".sport-filter"],

            ["Owner", ".owner-filter"],

            ["Surface", ".surface-filter"],

            ["Floodlights", ".floodlight-filter"]

        ];

        groups.forEach(([field, selector]) => {

            checkedTotal +=
                document.querySelectorAll(
                    selector + ":checked"
                ).length;

            addCheckboxClause(
                clauses,
                field,
                selector
            );

        });

        if (checkedTotal === 0) {
            return "1=0";
        }

        return clauses.length
            ? clauses.join(" AND ")
            : "1=1";

    }

    function buildAnalysisWhere() {

        const filters =
            buildCurrentFilterWhere();

        if (filters === "1=0") {
            return "1=0";
        }

        if (filters === "1=1") {
            return PRIVATE_RESIDENCE_WHERE;
        }

        return (

            PRIVATE_RESIDENCE_WHERE +
            " AND (" +
            filters +
            ")"

        );

    }

    async function applyFilters() {

        if (!facilitiesLayerView) {
            return;
        }

        facilitiesLayerView.filter = {

            where: buildCurrentFilterWhere()

        };

        clearSelection();

        if (!listOpen && analysisMode === "normal") {
            showNormalPanel();
        }

        refreshList(true);

        refreshSportIcons();

        updateResultCount();

        if (
            analysisMode === "catchment" &&
            lastCatchmentPoint
        ) {

            runCatchment(lastCatchmentPoint);

        }

        if (analysisMode === "lens") {

            runFocusSearch();

        }

        if (analysisMode === "coverage") {

            refreshCoverage();

        }

    }

    async function updateResultCount() {

        const requestId = ++countRequestId;

        try {

            const query =
                facilitiesLayer.createQuery();

            query.where = buildAnalysisWhere();

            const count =
                await facilitiesLayer.queryFeatureCount(query);

            if (requestId !== countRequestId) {
                return;
            }

            text(
                "resultCount",
                num(count) + " facilities"
            );

        } catch (error) {

            console.error(
                "FACILITY COUNT ERROR:",
                error
            );

        }

    }

    // =====================================================
    // BLACK SPORT ICONS
    // =====================================================

    function chooseSportIcon(feature) {

        const sport =
            feature.attributes.Sport;

        const options =
            sportIcons[sport];

        if (!options || !options.length) {
            return null;
        }

        const id =
            Math.abs(
                Number(feature.attributes.OBJECTID) || 0
            );

        return options[id % options.length];

    }

    function blackIcon(file) {

        if (iconCache.has(file)) {
            return iconCache.get(file);
        }

        const promise = new Promise(resolve => {

            const img = new Image();

            img.onload = function () {

                try {

                    const canvas =
                        document.createElement("canvas");

                    canvas.width = img.naturalWidth;

                    canvas.height = img.naturalHeight;

                    const ctx =
                        canvas.getContext("2d");

                    ctx.drawImage(img, 0, 0);

                    ctx.globalCompositeOperation =
                        "source-in";

                    ctx.fillStyle = "#000000";

                    ctx.fillRect(

                        0,
                        0,
                        canvas.width,
                        canvas.height

                    );

                    resolve(
                        canvas.toDataURL("image/png")
                    );

                } catch (error) {

                    console.warn(
                        "Cannot recolour icon:",
                        file,
                        error
                    );

                    resolve(null);

                }

            };

            img.onerror = function () {

                console.warn(
                    "Icon missing:",
                    file
                );

                resolve(null);

            };

            img.src =
                new URL(
                    file,
                    document.baseURI
                ).href;

        });

        iconCache.set(
            file,
            promise
        );

        return promise;

    }

    async function refreshSportIcons() {

        const requestId = ++sportIconRequestId;

        sportIconLayer.removeAll();

        if (
            !facilitiesLayerView ||
            !view.extent ||
            view.zoom < SPORT_ICON_MIN_ZOOM
        ) {

            return;

        }

        const where = buildAnalysisWhere();

        if (where === "1=0") {
            return;
        }

        const iconSportsSql =
            Object.keys(sportIcons)

                .map(sport =>

                    "'" + escapeSql(sport) + "'"

                )

                .join(",");

        const query =
            makeQuery(

                view.extent,

                "(" + where + ")" +
                " AND Sport IN (" +
                iconSportsSql +
                ")",

                ["OBJECTID", "Sport"],

                true

            );

        try {

            const response =
                await facilitiesLayer.queryFeatures(query);

            if (requestId !== sportIconRequestId) {
                return;
            }

            const candidates = [];

            response.features.forEach(feature => {

                const geometry = feature.geometry;

                if (!geometry || !geometry.extent) {
                    return;
                }

                const icon =
                    chooseSportIcon(feature);

                if (!icon) {
                    return;
                }

                const centre =
                    getGeometryCentre(geometry);

                if (!centre) {
                    return;
                }

                const extent = geometry.extent;

                const topLeft = view.toScreen(

                    new Point({

                        x: extent.xmin,

                        y: extent.ymax,

                        spatialReference:
                            extent.spatialReference

                    })

                );

                const bottomRight = view.toScreen(

                    new Point({

                        x: extent.xmax,

                        y: extent.ymin,

                        spatialReference:
                            extent.spatialReference

                    })

                );

                if (!topLeft || !bottomRight) {
                    return;
                }

                const width =
                    Math.abs(bottomRight.x - topLeft.x);

                const height =
                    Math.abs(bottomRight.y - topLeft.y);

                const iconSize = Math.min(

                    SPORT_ICON_MAX_SIZE,

                    Math.min(width, height) *
                    SPORT_ICON_POLYGON_RATIO

                );

                if (iconSize < SPORT_ICON_MIN_SIZE) {
                    return;
                }

                candidates.push({

                    centre: centre,

                    file: icon,

                    size: iconSize

                });

            });

            const uniqueFiles = [

                ...new Set(
                    candidates.map(item => item.file)
                )

            ];

            const urls = new globalThis.Map(

                await Promise.all(

                    uniqueFiles.map(async file => [

                        file,

                        await blackIcon(file)

                    ])

                )

            );

            if (requestId !== sportIconRequestId) {
                return;
            }

            const graphics = [];

            candidates.forEach(item => {

                const url = urls.get(item.file);

                if (!url) {
                    return;
                }

                graphics.push(

                    new Graphic({

                        geometry: item.centre,

                        symbol: {

                            type: "picture-marker",

                            url: url,

                            width: item.size + "px",

                            height: item.size + "px"

                        }

                    })

                );

            });

            if (requestId === sportIconRequestId) {

                sportIconLayer.addMany(graphics);

            }

        } catch (error) {

            console.error(
                "SPORT ICON ERROR:",
                error
            );

        }

    }

    // =====================================================
    // LIVE LIST VIEW
    // =====================================================

    function setList(open) {

        if (open === listOpen) {
            return;
        }

        listOpen = open;

        clearTimeout(listTimer);

        ++listSeq;
        ++listPageSeq;
        ++listSelectionSeq;

        listKey = "";

        listLoading = false;

        // The map always remains visible.

        $("mapSurface").classList.remove(
            "is-hidden"
        );

        $("mapSurface").inert = false;

        $("mapSurface").removeAttribute(
            "aria-hidden"
        );

        detailsPanel.classList.toggle(
            "list-active",
            open
        );

        hide(
            "listPanel",
            !open
        );

        $("mapViewButton").setAttribute(

            "aria-pressed",

            String(!open)

        );

        $("listViewButton").setAttribute(

            "aria-pressed",

            String(open)

        );

        text(

            "listViewButton",

            open ? "Hide List" : "List View"

        );

        if (open) {

            clearSelection();

            text(
                "rightPanelHeading",
                "Facilities in view"
            );

            openMobilePanel("details");

            refreshList(true);

            $("listHeading").focus();

        } else {

            showNormalPanel();

            if (mobileQuery.matches) {

                closeMobilePanels();

            }

        }

    }

    // =====================================================
    // LIVE LIST PAGINATION
    // =====================================================

    function pageControls() {

        const pages = Math.max(

            1,

            Math.ceil(
                listCount / LIST_PAGE_SIZE
            )

        );

        text(

            "listPage",

            `Page ${listPage + 1} of ${pages}`

        );

        $("listPrevious").disabled =

            listLoading ||
            listPage === 0;

        $("listNext").disabled =

            listLoading ||
            listPage + 1 >= pages;

    }

    function setListBusy(busy) {

        listLoading = busy;

        $("listResults").setAttribute(

            "aria-busy",

            String(busy)

        );

        $("listResults")

            .querySelectorAll("button")

            .forEach(button => {

                button.disabled = busy;

            });

        pageControls();

    }

    function listError(error) {

        console.error(
            "LIVE LIST ERROR:",
            error
        );

        $("listResults").replaceChildren();

        text(

            "listStatus",

            "Unable to load facilities. Move the map or reopen List View to retry."

        );

        listCount = 0;

        listPage = 0;

        listKey = "";

        setListBusy(false);

    }

    // =====================================================
    // LIST PAGE QUERY
    //
    // Only 25 records are requested at a time.
    // No geometry is downloaded for the facility list.
    // =====================================================

    function listPageQuery(
        extent,
        where,
        page
    ) {

        const query =
            makeQuery(

                extent,

                where,

                listFields,

                false

            );

        query.start =
            page * LIST_PAGE_SIZE;

        query.num =
            LIST_PAGE_SIZE;

        query.orderByFields = [

            "OBJECTID ASC"

        ];

        return query;

    }

    // =====================================================
    // REFRESH LIVE LIST
    // =====================================================

    function scheduleListRefresh() {

        if (!listOpen) {
            return;
        }

        clearTimeout(listTimer);

        listTimer = setTimeout(

            () => refreshList(),

            LIVE_LIST_DELAY

        );

    }

    async function refreshList(force = false) {

        if (
            !facilitiesLayerView ||
            !listOpen ||
            !view.extent
        ) {

            return;

        }

        clearTimeout(listTimer);

        const extent =
            view.extent.clone();

        const where =
            buildAnalysisWhere();

        const key = [

            extent.xmin,
            extent.ymin,
            extent.xmax,
            extent.ymax,
            where

        ].join("|");

        if (!force && key === listKey) {
            return;
        }

        listKey = key;

        const requestId = ++listSeq;

        ++listPageSeq;
        ++listSelectionSeq;

        listPage = 0;

        listCount = 0;

        listExtent = extent;

        listWhere = where;

        setListBusy(true);

        text(

            "listStatus",

            "Updating facilities in view…"

        );

        try {

            // Count and first page are requested together.

            const countQuery =
                makeQuery(

                    extent,

                    where,

                    ["OBJECTID"],

                    false

                );

            const pageQuery =
                listPageQuery(

                    extent,

                    where,

                    0

                );

            const [count, response] =
                await Promise.all([

                    facilitiesLayer.queryFeatureCount(
                        countQuery
                    ),

                    facilitiesLayer.queryFeatures(
                        pageQuery
                    )

                ]);

            // Ignore old requests after moving the map.

            if (
                requestId !== listSeq ||
                !listOpen
            ) {

                return;

            }

            listCount = count;

            displayListFeatures(
                response.features || []
            );

            setListBusy(false);

        } catch (error) {

            if (
                requestId === listSeq &&
                listOpen
            ) {

                listError(error);

            }

        }

    }

    // =====================================================
    // LOAD ANOTHER LIST PAGE
    // =====================================================

    async function renderListPage() {

        if (
            !listOpen ||
            !listExtent ||
            listLoading
        ) {

            return;

        }

        const requestId = ++listPageSeq;

        const extentRequestId = listSeq;

        ++listSelectionSeq;

        setListBusy(true);

        text(
            "listStatus",
            "Loading facilities…"
        );

        try {

            const query =
                listPageQuery(

                    listExtent,

                    listWhere,

                    listPage

                );

            const response =
                await facilitiesLayer.queryFeatures(query);

            if (
                requestId !== listPageSeq ||
                extentRequestId !== listSeq ||
                !listOpen
            ) {

                return;

            }

            displayListFeatures(
                response.features || []
            );

            setListBusy(false);

        } catch (error) {

            if (
                requestId === listPageSeq &&
                extentRequestId === listSeq &&
                listOpen
            ) {

                listError(error);

            }

        }

    }

    // =====================================================
    // DISPLAY LIVE FACILITY CARDS
    // =====================================================

    function displayListFeatures(features) {

        const results =
            $("listResults");

        if (
            results.contains(
                document.activeElement
            )
        ) {

            $("listHeading").focus();

        }

        results.replaceChildren();

        if (!features.length) {

            text(

                "listStatus",

                `${num(listCount)} facilities in view`

            );

            const message =
                document.createElement("p");

            message.textContent =
                listCount === 0

                    ? "No matching facilities. Zoom out or change your filters."

                    : "No results on this page. Reopen List View to refresh.";

            results.appendChild(message);

            return;

        }

        const start =
            listPage * LIST_PAGE_SIZE;

        const end =
            start + features.length;

        text(

            "listStatus",

            `${num(listCount)} facilities in view. Showing ${num(start + 1)}–${num(end)}.`

        );

        const list =
            document.createElement("ol");

        list.className =
            "facility-list";

        list.start = start + 1;

        list.setAttribute(

            "role",

            "list"

        );

        list.setAttribute(

            "aria-label",

            "Facilities in the current map area"

        );

        features.forEach(feature => {

            const a = feature.attributes;

            const name =
                facilityName(a);

            const sport =
                displaySportName(a.Sport);

            const item =
                document.createElement("li");

            const heading =
                document.createElement("h3");

            heading.textContent = name;

            item.appendChild(heading);

            // Sport label

            const sportLabel =
                document.createElement("span");

            sportLabel.className =
                "list-sport-label";

            sportLabel.textContent = sport;

            const colour =
                sportColours[a.Sport] ||
                [130, 130, 130];

            sportLabel.style.borderLeft =

                `5px solid rgb(${colour.join(",")})`;

            item.appendChild(sportLabel);

            // Attributes

            const dl =
                document.createElement("dl");

            const values = [

                [
                    "Facility type",
                    cleanValue(a.Infrastructure_Type)
                ],

                [
                    "Local Authority",
                    titleCase(a.Local_Authority)
                ],

                [
                    "Ownership",
                    cleanValue(a.Owner)
                ],

                [
                    "Surface",
                    cleanValue(a.Surface)
                ],

                [
                    "Floodlights",
                    formatFloodlights(a.Floodlights)
                ]

            ];

            values.forEach(([label, value]) => {

                const group =
                    document.createElement("div");

                const dt =
                    document.createElement("dt");

                const dd =
                    document.createElement("dd");

                dt.textContent = label;

                dd.textContent = value;

                group.append(dt, dd);

                dl.appendChild(group);

            });

            item.appendChild(dl);

            // Facility buttons

            const actions =
                document.createElement("div");

            actions.className =
                "row-actions";

            const detailsButton =
                document.createElement("button");

            detailsButton.type = "button";

            detailsButton.textContent =
                "View details";

            detailsButton.setAttribute(

                "aria-label",

                `View details for ${name}, ${sport}`

            );

            detailsButton.onclick = () => {

                selectFacilityFromList(

                    a.OBJECTID,

                    false

                );

            };

            const zoomButton =
                document.createElement("button");

            zoomButton.type = "button";

            zoomButton.textContent =
                "Zoom to";

            zoomButton.setAttribute(

                "aria-label",

                `Zoom to ${name}, ${sport}`

            );

            zoomButton.onclick = () => {

                selectFacilityFromList(

                    a.OBJECTID,

                    true

                );

            };

            actions.append(

                detailsButton,

                zoomButton

            );

            item.appendChild(actions);

            list.appendChild(item);

        });

        results.appendChild(list);

    }

    // =====================================================
    // SELECT A FACILITY FROM THE LIVE LIST
    // =====================================================

    async function selectFacilityFromList(
        objectId,
        zoom
    ) {

        if (listLoading || !listOpen) {
            return;
        }

        const requestId = ++listSelectionSeq;

        const extentRequestId = listSeq;

        try {

            // Full geometry is only retrieved when required.

            const query =
                makeQuery(

                    null,

                    buildAnalysisWhere(),

                    ["*"],

                    true

                );

            query.objectIds = [objectId];

            const response =
                await facilitiesLayer.queryFeatures(query);

            if (
                requestId !== listSelectionSeq ||
                extentRequestId !== listSeq ||
                !listOpen
            ) {

                return;

            }

            const feature =
                response.features[0];

            if (!feature) {

                text(

                    "listStatus",

                    "This facility is no longer available."

                );

                return;

            }

            setList(false);

            setMode("normal");

            selectFacilities([feature]);

            if (zoom) {

                zoomFeature(feature);

            }

            $("rightPanelHeading").focus();

        } catch (error) {

            console.error(
                "LIST SELECTION ERROR:",
                error
            );

            if (
                requestId === listSelectionSeq &&
                extentRequestId === listSeq &&
                listOpen
            ) {

                text(

                    "listStatus",

                    "Unable to open the selected facility. Please try again."

                );

            }

        }

    }

    // =====================================================
    // MAP NAVIGATION
    // =====================================================

    function go(target) {

        return view.goTo(

            target,

            { animate: false }

        ).catch(error => {

            if (error.name !== "AbortError") {

                console.error(error);

            }

        });

    }

    function zoomFeature(feature) {

        if (!feature || !feature.geometry) {
            return;
        }

        go(

            feature.geometry.extent

                ? feature.geometry.extent.expand(2.2)

                : feature.geometry

        );

    }

    function home() {

        go({

            center: IRELAND_CENTER,

            zoom: IRELAND_ZOOM

        });

    }

    function pan(dx, dy) {

        if (!view.extent) {
            return;
        }

        const extent =
            view.extent.clone();

        go(

            extent.offset(

                dx * extent.width * 0.5,

                dy * extent.height * 0.5

            )

        );

    }

    // =====================================================
    // SET UP LIVE LIST
    // =====================================================

    function setupListControls() {

        const panel = $("listPanel");

        // Move List View from the map to the right panel.

        detailsPanel.appendChild(panel);

        text(
            "listHeading",
            "Current map area"
        );

        const intro =
            panel.querySelector("p");

        if (intro) {

            intro.textContent =

                "The list updates as you move or zoom the map and reflects your selected filters.";

        }

        $("listViewButton").setAttribute(

            "aria-controls",

            "listPanel"

        );

        $("mapViewButton").onclick = () => {

            setList(false);

            $("mapViewButton").focus();

        };

        $("listViewButton").onclick = () => {

            if (listOpen) {

                setList(false);

                $("listViewButton").focus();

            } else {

                setMode("normal");

                setList(true);

            }

        };

        $("listZoomIn").onclick = () => {

            go({

                center: view.center,

                zoom: view.zoom + 1

            });

        };

        $("listZoomOut").onclick = () => {

            go({

                center: view.center,

                zoom: Math.max(6, view.zoom - 1)

            });

        };

        $("listHome").onclick = home;

        $("listNorth").onclick =
            () => pan(0, 1);

        $("listSouth").onclick =
            () => pan(0, -1);

        $("listEast").onclick =
            () => pan(1, 0);

        $("listWest").onclick =
            () => pan(-1, 0);

        $("listPrevious").onclick = () => {

            if (!listLoading && listPage > 0) {

                listPage--;

                renderListPage();

                $("listHeading").focus();

            }

        };

        $("listNext").onclick = () => {

            if (

                !listLoading &&

                (listPage + 1) *
                LIST_PAGE_SIZE < listCount

            ) {

                listPage++;

                renderListPage();

                $("listHeading").focus();

            }

        };

        // Suggestions app link

        const suggestButton =
            $("suggestButton");

        if (SUGGEST_CHANGES_URL) {

            suggestButton.setAttribute(

                "aria-disabled",

                "false"

            );

            hide("suggestStatus");

            suggestButton.onclick = () => {

                window.open(

                    SUGGEST_CHANGES_URL,

                    "_blank",

                    "noopener,noreferrer"

                );

            };

        } else {

            suggestButton.setAttribute(

                "aria-disabled",

                "true"

            );

            hide(
                "suggestStatus",
                false
            );

            text(
                "suggestStatus",
                "Coming soon"
            );

        }

    }

    // =====================================================
    // APPLICATION CONTROLS
    // =====================================================

    function setupControls() {

        $("selectAllFilters").onclick = () => {

            document.querySelectorAll(

                ".sport-filter, .owner-filter, .surface-filter, .floodlight-filter"

            ).forEach(item => {

                item.checked = true;

            });

            applyFilters();

        };

        $("deselectAllFilters").onclick = () => {

            document.querySelectorAll(

                ".sport-filter, .owner-filter, .surface-filter, .floodlight-filter"

            ).forEach(item => {

                item.checked = false;

            });

            applyFilters();

        };

        $("normalModeButton").onclick =
            () => setMode("normal");

        $("catchmentModeButton").onclick =
            () => setMode("catchment");

        $("lensModeButton").onclick =
            () => setMode("lens");

        $("coverageModeButton").onclick =
            () => setMode("coverage");

        $("lensRadiusSelect").onchange = () => {

            lensRadiusKm =
                Number(
                    $("lensRadiusSelect").value
                );

            text(

                "lensRadiusLabel",

                lensRadiusKm + " km"

            );

            updateLensSize();

            runFocusSearch();

        };

        $("coverageSportSelect").onchange = () => {

            coverageSport =
                $("coverageSportSelect").value;

            refreshCoverage();

        };

        $("coverageRadiusSelect").onchange = () => {

            coverageRadiusKm =
                Number(
                    $("coverageRadiusSelect").value
                );

            refreshCoverage();

        };

        $("focusBreakdownField").onchange =
            renderFocusBreakdown;

        $("focusResultsLimit").onchange =
            renderFocusBreakdown;

        $("clearAnalysisButton").onclick =
            clearAnalysis;

        $("homeButton").onclick = home;

        $("zoomToFacility").onclick = () => {

            zoomFeature(selectedGraphic);

        };

        $("closeDetails").onclick = () => {

            if (listOpen) {

                setList(false);

                $("listViewButton").focus();

                return;

            }

            if (analysisMode === "normal") {

                clearSelection();

                showNormalPanel();

            } else if (analysisMode === "catchment") {

                clearAnalysis();

            }

            closeMobilePanels();

            if (mobileQuery.matches) {

                $("mobileDetailsButton").focus();

            }

        };

        $("previousFacility").onclick = () => {

            if (!selectedGraphics.length) {
                return;
            }

            selectedIndex = (

                selectedIndex - 1 +
                selectedGraphics.length

            ) % selectedGraphics.length;

            showCurrentFacility();

        };

        $("nextFacility").onclick = () => {

            if (!selectedGraphics.length) {
                return;
            }

            selectedIndex = (

                selectedIndex + 1

            ) % selectedGraphics.length;

            showCurrentFacility();

        };

        $("previousFacility").setAttribute(

            "aria-label",

            "Previous overlapping facility"

        );

        $("nextFacility").setAttribute(

            "aria-label",

            "Next overlapping facility"

        );

    }

    // =====================================================
    // ANALYSIS MODES
    // =====================================================

    function setMode(mode) {

        if (listOpen) {

            setList(false);

        }

        analysisMode = mode;

        ++catchmentRequestId;
        ++lensRequestId;
        ++coverageRequestId;
        ++selectionRequestId;

        clearTimeout(lensRefreshTimer);

        clearSelection();

        const modes = {

            normal: "normalModeButton",

            catchment: "catchmentModeButton",

            lens: "lensModeButton",

            coverage: "coverageModeButton"

        };

        Object.entries(modes).forEach(([name, id]) => {

            $(id).classList.toggle(

                "active",

                name === mode

            );

            $(id).setAttribute(

                "aria-pressed",

                String(name === mode)

            );

        });

        hide("lensControls");

        hide("coverageControls");

        hide("fixedLens");

        hide("focusBreakdownControls");

        hide("mapAnalysisBadge");

        analysisLayer.removeAll();

        coverageLayer.removeAll();

        if (mode === "normal") {

            text(

                "analysisModeStatus",

                "Map Search enabled."

            );

            showNormalPanel();

        }

        if (mode === "catchment") {

            text(

                "mapAnalysisBadge",

                "Catchment Area — click a location"

            );

            hide(
                "mapAnalysisBadge",
                false
            );

            text(

                "analysisModeStatus",

                "Click a location to calculate 1, 2, 4 and 8 km catchments."

            );

            if (lastCatchmentPoint) {

                runCatchment(
                    lastCatchmentPoint
                );

            } else {

                showAnalysisMessage(

                    "Catchment Area",

                    "Click a point on the map."

                );

            }

        }

        if (mode === "lens") {

            hide(
                "lensControls",
                false
            );

            hide(
                "fixedLens",
                false
            );

            text(
                "mapAnalysisBadge",
                "Focus Search"
            );

            hide(
                "mapAnalysisBadge",
                false
            );

            text(

                "analysisModeStatus",

                "Move the map beneath the fixed focus area."

            );

            updateLensSize();

            runFocusSearch();

        }

        if (mode === "coverage") {

            hide(
                "coverageControls",
                false
            );

            text(

                "mapAnalysisBadge",

                "Coverage Gaps"

            );

            hide(
                "mapAnalysisBadge",
                false
            );

            text(

                "analysisModeStatus",

                "Choose a sport and radius to identify areas outside facility coverage."

            );

            showAnalysisMessage(

                "Coverage Gaps",

                "Choose a sport and coverage radius."

            );

            refreshCoverage();

        }

    }

    // =====================================================
    // MAP WATCHERS
    // =====================================================

    function setupMapWatchers() {

        view.watch("extent", () => {

            scheduleListRefresh();

        });

        view.watch("center", () => {

            scheduleFocusRefresh();

        });

        view.watch("resolution", () => {

            scheduleFocusRefresh();

        });

        view.watch("stationary", stationary => {

            if (!stationary) {

                return;

            }

            refreshSportIcons();

            refreshList();

            if (analysisMode === "coverage") {

                refreshCoverage();

            }

            if (analysisMode === "lens") {

                clearTimeout(lensRefreshTimer);

                runFocusSearch();

            }

        });

        view.on("click", event => {

            if (analysisMode === "catchment") {

                runCatchment(event.mapPoint);

                openMobilePanel("details");

                return;

            }

            if (analysisMode === "normal") {

                selectFacilityFromClick(event);

            }

        });

    }

    // =====================================================
    // MAP SEARCH
    // =====================================================

    async function selectFacilityFromClick(event) {

        const requestId = ++selectionRequestId;

        const clickedPoint = event.mapPoint;

        if (!clickedPoint) {
            return;
        }

        const topLeft = view.toMap({

            x: event.x - CLICK_TOLERANCE_PIXELS,

            y: event.y - CLICK_TOLERANCE_PIXELS

        });

        const bottomRight = view.toMap({

            x: event.x + CLICK_TOLERANCE_PIXELS,

            y: event.y + CLICK_TOLERANCE_PIXELS

        });

        if (!topLeft || !bottomRight) {
            return;
        }

        const extent = new Extent({

            xmin: Math.min(topLeft.x, bottomRight.x),

            ymin: Math.min(topLeft.y, bottomRight.y),

            xmax: Math.max(topLeft.x, bottomRight.x),

            ymax: Math.max(topLeft.y, bottomRight.y),

            spatialReference: view.spatialReference

        });

        try {

            const query =
                makeQuery(

                    extent,

                    buildAnalysisWhere(),

                    ["*"],

                    true

                );

            const response =
                await facilitiesLayer.queryFeatures(query);

            if (

                requestId !== selectionRequestId ||

                analysisMode !== "normal"

            ) {

                return;

            }

            const nearby =
                response.features || [];

            if (!nearby.length) {

                clearSelection();

                if (!listOpen) {

                    showNormalPanel();

                }

                return;

            }

            const overlapping =
                nearby.filter(feature => {

                    try {

                        return geometryEngine.intersects(

                            feature.geometry,

                            clickedPoint

                        );

                    } catch {

                        return false;

                    }

                });

            if (overlapping.length) {

                overlapping.sort((a, b) =>

                    getPolygonArea(a.geometry) -
                    getPolygonArea(b.geometry)

                );

                selectFacilities(overlapping);

                return;

            }

            let nearest = nearby[0];

            let shortest = Infinity;

            nearby.forEach(feature => {

                try {

                    const distance =
                        geometryEngine.distance(

                            clickedPoint,

                            feature.geometry,

                            "meters"

                        );

                    if (distance < shortest) {

                        shortest = distance;

                        nearest = feature;

                    }

                } catch {

                    // Ignore invalid geometry.

                }

            });

            selectFacilities([nearest]);

        } catch (error) {

            console.error(

                "MAP SEARCH ERROR:",

                error

            );

        }

    }

    // =====================================================
    // FACILITY SELECTION
    // =====================================================

    function clearSelection() {

        ++selectionRequestId;

        if (highlightHandle) {

            highlightHandle.remove();

            highlightHandle = null;

        }

        selectionGraphicsLayer.removeAll();

        selectedGraphics = [];

        selectedGraphic = null;

        selectedIndex = 0;

    }

    function selectFacilities(graphics) {

        if (!graphics || !graphics.length) {
            return;
        }

        if (listOpen) {

            setList(false);

        }

        clearSelection();

        selectedGraphics = graphics;

        selectedIndex = 0;

        const ids = graphics

            .map(feature => feature.attributes.OBJECTID)

            .filter(id =>

                id !== null &&
                id !== undefined

            );

        if (
            facilitiesLayerView &&
            ids.length
        ) {

            highlightHandle =
                facilitiesLayerView.highlight(ids);

        }

        showCurrentFacility();

    }

    function drawSelectedPolygons() {

        selectionGraphicsLayer.removeAll();

        selectedGraphics.forEach((feature, index) => {

            selectionGraphicsLayer.add(

                new Graphic({

                    geometry: feature.geometry,

                    symbol: {

                        type: "simple-fill",

                        color: [

                            0,
                            190,
                            170,

                            index === selectedIndex
                                ? 0.14
                                : 0.04

                        ],

                        outline: {

                            color:

                                index === selectedIndex

                                    ? [0, 70, 60]

                                    : [0, 205, 180],

                            width:

                                index === selectedIndex
                                    ? 4
                                    : 3

                        }

                    }

                })

            );

        });

    }

    function showCurrentFacility() {

        selectedGraphic =
            selectedGraphics[selectedIndex];

        if (!selectedGraphic) {
            return;
        }

        drawSelectedPolygons();

        showFacilityDetails(
            selectedGraphic.attributes
        );

        hide(

            "selectionNavigator",

            selectedGraphics.length <= 1

        );

        text(

            "selectionPosition",

            `${selectedIndex + 1} of ${selectedGraphics.length}`

        );

    }

    // =====================================================
    // FACILITY DETAILS
    // =====================================================

    function showFacilityDetails(a) {

        text(

            "rightPanelHeading",

            "Facility details"

        );

        hide("emptyState");

        hide("analysisDetails");

        hide("listPanel");

        hide(
            "facilityDetails",
            false
        );

        openMobilePanel("details");

        text(

            "detailTitle",

            facilityName(a)

        );

        text(

            "detailSportTag",

            displaySportName(a.Sport)

        );

        const colour =
            sportColours[a.Sport] ||
            [130, 130, 130];

        $("detailSportTag").style.background =

            `rgb(${colour.join(",")})`;

        // Choose a readable foreground colour.

        const luminance = colour

            .map(value => value / 255)

            .map(value =>

                value <= 0.04045

                    ? value / 12.92

                    : Math.pow(
                        (value + 0.055) / 1.055,
                        2.4
                    )

            );

        const relativeLuminance =

            luminance[0] * 0.2126 +

            luminance[1] * 0.7152 +

            luminance[2] * 0.0722;

        $("detailSportTag").style.color =

            relativeLuminance > 0.179

                ? "#000000"

                : "#ffffff";

        text(

            "detailTypeTag",

            cleanValue(a.Infrastructure_Type)

        );

        text(

            "detailSport",

            displaySportName(a.Sport)

        );

        text(

            "detailInfrastructure",

            cleanValue(a.Infrastructure_Type)

        );

        const pool =

            a.Sport === "Swimming Indoor" ||

            a.Sport === "Swimming Outdoor";

        hide(
            "poolLengthRow",
            !pool
        );

        hide(
            "poolBreadthRow",
            !pool
        );

        if (pool) {

            text(

                "detailPoolLength",

                formatDimension(a.Pool_Length)

            );

            // Display label is Pool width.
            // Actual ArcGIS field is Pool_Breadth.

            text(

                "detailPoolBreadth",

                formatDimension(a.Pool_Breadth)

            );

        }

        text(

            "detailSurface",

            cleanValue(a.Surface)

        );

        text(

            "detailFloodlights",

            formatFloodlights(a.Floodlights)

        );

        text(

            "detailOwner",

            cleanValue(a.Owner)

        );

        text(

            "detailOwnerName",

            cleanValue(a.Owner_Name)

        );

        text(

            "detailSize",

            cleanValue(a.Facility_Size)

        );

        text(

            "detailQuality",

            formatQuality(a.Quality)

        );

        text(

            "detailMultiUse",

            cleanValue(a.Multi_Use)

        );

        text(

            "detailLA",

            titleCase(a.Local_Authority)

        );

        text(

            "detailLEA",

            titleCase(a.LEA)

        );

        text(

            "detailArea",

            formatArea(a.Area_msq)

        );

    }

    // =====================================================
    // CATCHMENT AREA
    // =====================================================

    async function runCatchment(point) {

        if (!point) {
            return;
        }

        lastCatchmentPoint = point;

        const requestId =
            ++catchmentRequestId;

        analysisLayer.removeAll();

        const buffers =
            CATCHMENT_RADII.map(radius =>

                geometryEngine.geodesicBuffer(

                    point,

                    radius,

                    "kilometers"

                )

            );

        buffers

            .slice()

            .reverse()

            .forEach(buffer => {

                analysisLayer.add(

                    new Graphic({

                        geometry: buffer,

                        symbol: {

                            type: "simple-fill",

                            color: [0, 140, 105, 0.035],

                            outline: {

                                color: [0, 115, 85, 0.9],

                                width: 1.7

                            }

                        }

                    })

                );

            });

        analysisLayer.add(

            new Graphic({

                geometry: point,

                symbol: {

                    type: "simple-marker",

                    size: 11,

                    color: [0, 105, 78],

                    outline: {

                        color: "white",

                        width: 2

                    }

                }

            })

        );

        showAnalysisMessage(

            "Catchment Area",

            "Counting facilities…"

        );

        $("analysisTotals").innerHTML =

            CATCHMENT_RADII.map(radius => `

                <div class="analysis-total-card">

                    <span>Within ${radius} km</span>

                    <strong>…</strong>

                </div>

            `).join("");

        try {

            const query =
                makeQuery(

                    buffers[3],

                    buildAnalysisWhere(),

                    [

                        "OBJECTID",

                        "Sport",

                        "Infrastructure_Type"

                    ],

                    true

                );

            const features =
                await queryAllFeatures(query);

            if (

                requestId !== catchmentRequestId ||

                analysisMode !== "catchment"

            ) {

                return;

            }

            const unique =
                deduplicateFeatures(features);

            const results =
                buffers.map(buffer =>

                    unique.filter(feature => {

                        const centre =
                            getGeometryCentre(
                                feature.geometry
                            );

                        return centre &&

                            geometryEngine.intersects(

                                buffer,

                                centre

                            );

                    })

                );

            renderCatchmentResults(results);

        } catch (error) {

            console.error(

                "CATCHMENT ERROR:",

                error

            );

            if (
                requestId === catchmentRequestId &&
                analysisMode === "catchment"
            ) {

                text(

                    "analysisSubtitle",

                    "Unable to load catchment results."

                );

            }

        }

    }

    // =====================================================
    // QUERY ALL FEATURES
    //
    // Prevents large catchments from being truncated by
    // the ArcGIS service's feature transfer limit.
    // =====================================================

    async function queryAllFeatures(query) {

        const firstResponse =
            await facilitiesLayer.queryFeatures(query);

        if (!firstResponse.exceededTransferLimit) {

            return firstResponse.features || [];

        }

        const idQuery = query.clone();

        idQuery.returnGeometry = false;

        const ids =
            await facilitiesLayer.queryObjectIds(idQuery);

        const features = [];

        const batchSize = 500;

        for (

            let offset = 0;

            offset < ids.length;

            offset += batchSize

        ) {

            const batchQuery = query.clone();

            batchQuery.objectIds =

                ids.slice(

                    offset,

                    offset + batchSize

                );

            const response =
                await facilitiesLayer.queryFeatures(
                    batchQuery
                );

            if (response.exceededTransferLimit) {

                throw new Error(
                    "Feature batch exceeded the service transfer limit."
                );

            }

            features.push(
                ...response.features
            );

        }

        return features;

    }

    // =====================================================
    // CATCHMENT RESULTS
    // =====================================================

    function renderCatchmentResults(results) {

        text(

            "analysisTitle",

            "Facility catchment"

        );

        text(

            "analysisSubtitle",

            "All sport categories are shown. Red zeroes highlight missing provision within the selected filters."

        );

        $("analysisTotals").innerHTML =

            CATCHMENT_RADII.map((radius, index) => `

                <div class="analysis-total-card">

                    <span>

                        Within ${radius} km

                    </span>

                    <strong>

                        ${num(results[index].length)}

                    </strong>

                </div>

            `).join("");

        const counts =
            results.map(features =>

                countByField(features, "Sport")

            );

        let html = `

            <table class="analysis-table">

                <caption class="sr-only">

                    Facility counts by sport and catchment radius

                </caption>

                <thead>

                    <tr>

                        <th scope="col">Sport</th>

                        <th scope="col">1 km</th>

                        <th scope="col">2 km</th>

                        <th scope="col">4 km</th>

                        <th scope="col">8 km</th>

                    </tr>

                </thead>

                <tbody>

        `;

        allSportValues

            .slice()

            .sort((a, b) =>

                a.name.localeCompare(b.name)

            )

            .forEach(sport => {

                const values = counts.map(count =>

                    count[sport.code] || 0

                );

                html += `

                    <tr>

                        <th scope="row">

                            ${escapeHtml(
                                displaySportName(sport.name)
                            )}

                        </th>

                        ${values.map(value => `

                            <td class="${value === 0 ? "zero-result" : ""}">

                                ${num(value)}

                            </td>

                        `).join("")}

                    </tr>

                `;

            });

        html += `

                </tbody>

            </table>

        `;

        $("analysisTableContainer").innerHTML =
            html;

    }

    // =====================================================
    // FOCUS SEARCH
    // =====================================================

    function scheduleFocusRefresh() {

        if (analysisMode !== "lens") {
            return;
        }

        updateLensSize();

        hide(
            "lensLoading",
            false
        );

        clearTimeout(lensRefreshTimer);

        lensRefreshTimer = setTimeout(

            runFocusSearch,

            LIVE_FOCUS_DELAY

        );

    }

    async function runFocusSearch() {

        if (
            analysisMode !== "lens" ||
            !view.center
        ) {

            return;

        }

        const requestId = ++lensRequestId;

        updateLensSize();

        hide(
            "lensLoading",
            false
        );

        const buffer =
            geometryEngine.geodesicBuffer(

                view.center,

                lensRadiusKm,

                "kilometers"

            );

        const query =
            makeQuery(

                buffer,

                buildAnalysisWhere(),

                [

                    "OBJECTID",

                    "Sport",

                    "Infrastructure_Type",

                    "Owner",

                    "Surface",

                    "Facility_Size",

                    "Floodlights"

                ],

                true

            );

        try {

            const features =
                await queryAllFeatures(query);

            if (

                requestId !== lensRequestId ||

                analysisMode !== "lens"

            ) {

                return;

            }

            lastFocusFeatures =

                deduplicateFeatures(features)

                    .filter(feature => {

                        const centre =
                            getGeometryCentre(
                                feature.geometry
                            );

                        return centre &&

                            geometryEngine.intersects(

                                buffer,

                                centre

                            );

                    });

            hide("lensLoading");

            const counts =
                countByField(

                    lastFocusFeatures,

                    "Sport"

                );

            renderLens(

                lastFocusFeatures.length,

                counts

            );

            renderFocusPanel();

        } catch (error) {

            console.error(

                "FOCUS SEARCH ERROR:",

                error

            );

            if (
                requestId === lensRequestId &&
                analysisMode === "lens"
            ) {

                hide("lensLoading");

                showAnalysisMessage(

                    "Focus Search",

                    "Unable to load facilities in the current focus area."

                );

            }

        }

    }

    function renderFocusPanel() {

        text(

            "rightPanelHeading",

            "Focus Search"

        );

        showAnalysisPanel();

        hide(
            "focusBreakdownControls",
            false
        );

        hide(
            "summaryBlock",
            false
        );

        text(

            "analysisTitle",

            `${lensRadiusKm} km focus area`

        );

        text(

            "analysisSubtitle",

            "Live summary of facilities inside the current focus area."

        );

        const sportCounts =
            countByField(

                lastFocusFeatures,

                "Sport"

            );

        $("analysisTotals").innerHTML = `

            <div class="analysis-total-card">

                <span>Facilities</span>

                <strong>

                    ${num(lastFocusFeatures.length)}

                </strong>

            </div>

            <div class="analysis-total-card">

                <span>Sports represented</span>

                <strong>

                    ${Object.keys(sportCounts).length}

                </strong>

            </div>

        `;

        $("analysisTableContainer").innerHTML =
            "";

        renderFocusBreakdown();

    }

    function renderFocusBreakdown() {

        if (analysisMode !== "lens") {
            return;
        }

        const field =
            $("focusBreakdownField").value;

        const headings = {

            "Sport": "Sports",

            "Infrastructure_Type": "Facility types",

            "Owner": "Ownership types",

            "Surface": "Surface types",

            "Facility_Size": "Facility sizes",

            "Floodlights": "Floodlights"

        };

        text(

            "summaryHeading",

            headings[field] || "Results"

        );

        const counts =
            countByField(

                lastFocusFeatures,

                field

            );

        let entries =

            Object.entries(counts)

                .sort((a, b) => b[1] - a[1]);

        const limit =
            $("focusResultsLimit").value;

        if (limit !== "all") {

            entries =
                entries.slice(
                    0,
                    Number(limit)
                );

        }

        $("analysisSummary").innerHTML =

            entries.map(([value, count], index) => {

                let label = value;

                if (field === "Sport") {

                    label =
                        displaySportName(value);

                }

                if (field === "Floodlights") {

                    label =
                        formatFloodlights(value);

                }

                const colour =

                    field === "Sport"

                        ? (

                            sportColours[value] ||

                            [130, 130, 130]

                        )

                        : breakdownColours[

                            index %

                            breakdownColours.length

                        ];

                return `

                    <div class="analysis-summary-row">

                        <span

                            class="analysis-swatch"

                            aria-hidden="true"

                            style="background:rgb(${colour.join(",")})"

                        ></span>

                        <span>

                            ${escapeHtml(label)}

                        </span>

                        <strong>

                            ${num(count)}

                        </strong>

                    </div>

                `;

            }).join("");

    }

    // =====================================================
    // FOCUS LENS SIZE
    // =====================================================

    function updateLensSize() {

        if (
            analysisMode !== "lens" ||
            !view.center
        ) {

            return;

        }

        const buffer =
            geometryEngine.geodesicBuffer(

                view.center,

                lensRadiusKm,

                "kilometers"

            );

        if (!buffer || !buffer.extent) {
            return;
        }

        const extent = buffer.extent;

        const left = new Point({

            x: extent.xmin,

            y: extent.center.y,

            spatialReference:
                extent.spatialReference

        });

        const right = new Point({

            x: extent.xmax,

            y: extent.center.y,

            spatialReference:
                extent.spatialReference

        });

        const leftScreen =
            view.toScreen(left);

        const rightScreen =
            view.toScreen(right);

        if (!leftScreen || !rightScreen) {
            return;
        }

        const diameter = Math.hypot(

            rightScreen.x - leftScreen.x,

            rightScreen.y - leftScreen.y

        );

        const fixedLens = $("fixedLens");

        fixedLens.dataset.diameter =
            diameter;

        fixedLens.style.width =
            diameter + "px";

        fixedLens.style.height =
            diameter + "px";

        $("lensSvg").style.width =

            diameter + 150 + "px";

        $("lensSvg").style.height =

            diameter + 150 + "px";

    }

    // =====================================================
    // RADIAL FOCUS GRAPH
    // =====================================================

    function renderLens(
        total,
        sportCounts
    ) {

        text(
            "lensTotal",
            num(total)
        );

        const svg = $("lensSvg");

        const fixedLens = $("fixedLens");

        svg.replaceChildren();

        const diameter =
            Number(
                fixedLens.dataset.diameter
            ) || 0;

        if (diameter < 170) {

            svg.style.display = "none";

            fixedLens.classList.add(
                "compact-lens"
            );

            return;

        }

        svg.style.display = "block";

        fixedLens.classList.remove(
            "compact-lens"
        );

        const entries =

            Object.entries(sportCounts)

                .sort((a, b) => b[1] - a[1])

                .slice(0, 8);

        if (!entries.length) {
            return;
        }

        const compact = diameter < 280;

        const centre = 210;

        const baseRadius =
            compact ? 135 : 148;

        const maxExtra =
            compact ? 42 : 72;

        const maximum =
            Math.max(
                ...entries.map(entry => entry[1])
            );

        const angleStep =

            Math.PI * 2 / entries.length;

        entries.forEach(([sport, count], index) => {

            const angle =

                angleStep * index -

                Math.PI / 2;

            const extra =
                Math.max(

                    compact ? 14 : 24,

                    count / maximum * maxExtra

                );

            const colour =
                sportColours[sport] ||
                [125, 125, 125];

            const startX =

                centre +

                Math.cos(angle) * baseRadius;

            const startY =

                centre +

                Math.sin(angle) * baseRadius;

            const endX =

                centre +

                Math.cos(angle) *

                (baseRadius + extra);

            const endY =

                centre +

                Math.sin(angle) *

                (baseRadius + extra);

            const halo =
                createSvg("line");

            const bar =
                createSvg("line");

            [halo, bar].forEach(line => {

                line.setAttribute("x1", startX);

                line.setAttribute("y1", startY);

                line.setAttribute("x2", endX);

                line.setAttribute("y2", endY);

                line.setAttribute(

                    "stroke-linecap",

                    "round"

                );

            });

            halo.setAttribute(
                "stroke",
                "white"
            );

            halo.setAttribute(

                "stroke-width",

                compact ? 20 : 27

            );

            bar.setAttribute(

                "stroke",

                `rgb(${colour.join(",")})`

            );

            bar.setAttribute(

                "stroke-width",

                compact ? 12 : 18

            );

            svg.append(
                halo,
                bar
            );

            const labelRadius =

                baseRadius +

                extra +

                (compact ? 18 : 32);

            const label =
                createSvg("text");

            label.setAttribute(

                "x",

                centre +

                Math.cos(angle) *

                labelRadius

            );

            label.setAttribute(

                "y",

                centre +

                Math.sin(angle) *

                labelRadius

            );

            label.setAttribute(

                "text-anchor",

                "middle"

            );

            label.setAttribute(

                "dominant-baseline",

                "middle"

            );

            label.setAttribute(

                "class",

                "radial-label"

            );

            label.textContent =

                compact

                    ? String(count)

                    : `${displaySportName(sport)} ${count}`;

            svg.appendChild(label);

        });

    }

    // =====================================================
    // COVERAGE GAPS
    // =====================================================

    function buildCoverageSportList() {

        const select =
            $("coverageSportSelect");

        allSportValues

            .slice()

            .sort((a, b) =>

                a.name.localeCompare(b.name)

            )

            .forEach(item => {

                const option =
                    document.createElement("option");

                option.value = item.code;

                option.textContent =
                    item.name;

                select.appendChild(option);

            });

    }

    function buildCoverageWhere() {

        const clauses = [

            PRIVATE_RESIDENCE_WHERE,

            "Sport = '" +

            escapeSql(coverageSport) +

            "'"

        ];

        addCheckboxClause(

            clauses,

            "Owner",

            ".owner-filter"

        );

        addCheckboxClause(

            clauses,

            "Surface",

            ".surface-filter"

        );

        addCheckboxClause(

            clauses,

            "Floodlights",

            ".floodlight-filter"

        );

        return clauses.join(" AND ");

    }

    async function refreshCoverage() {

        const requestId =
            ++coverageRequestId;

        coverageLayer.removeAll();

        if (analysisMode !== "coverage") {
            return;
        }

        coverageSport =
            $("coverageSportSelect").value;

        coverageRadiusKm =
            Number(
                $("coverageRadiusSelect").value
            );

        if (!coverageSport) {

            text(

                "coverageStatus",

                "Select a sport to show coverage."

            );

            showAnalysisMessage(

                "Coverage Gaps",

                "Choose a sport and coverage radius."

            );

            return;

        }

        if (view.zoom < COVERAGE_MIN_ZOOM) {

            text(

                "coverageStatus",

                "Zoom in further to display coverage circles."

            );

            showAnalysisMessage(

                "Coverage Gaps",

                "Zoom in to calculate facility coverage."

            );

            return;

        }

        const currentSport = coverageSport;

        const currentRadius = coverageRadiusKm;

        text(

            "coverageStatus",

            "Calculating coverage…"

        );

        try {

            const query =
                makeQuery(

                    view.extent,

                    buildCoverageWhere(),

                    ["OBJECTID", "Sport"],

                    true

                );

            const count =
                await facilitiesLayer.queryFeatureCount(
                    query
                );

            if (

                requestId !== coverageRequestId ||

                analysisMode !== "coverage"

            ) {

                return;

            }

            if (count > COVERAGE_LIMIT) {

                text(

                    "coverageStatus",

                    `${num(count)} facilities visible. Zoom in further.`

                );

                showAnalysisMessage(

                    "Coverage Gaps",

                    "Too many facilities to display coverage at this scale."

                );

                return;

            }

            const response =
                await facilitiesLayer.queryFeatures(
                    query
                );

            if (

                requestId !== coverageRequestId ||

                analysisMode !== "coverage"

            ) {

                return;

            }

            const colour =
                sportColours[currentSport] ||
                [0, 145, 105];

            const graphics = [];

            response.features.forEach(feature => {

                const centre =
                    getGeometryCentre(
                        feature.geometry
                    );

                if (!centre) {
                    return;
                }

                const buffer =
                    geometryEngine.geodesicBuffer(

                        centre,

                        currentRadius,

                        "kilometers"

                    );

                graphics.push(

                    new Graphic({

                        geometry: buffer,

                        symbol: {

                            type: "simple-fill",

                            color: [...colour, 0.12],

                            outline: {

                                color: [...colour, 0.65],

                                width: 1.4

                            }

                        }

                    })

                );

            });

            coverageLayer.addMany(graphics);

            text(

                "coverageStatus",

                `${num(graphics.length)} facilities shown with ${currentRadius} km coverage.`

            );

            showAnalysisMessage(

                "Coverage Gaps",

                `${displaySportName(currentSport)} facilities with ${currentRadius} km straight-line coverage.`

            );

            $("analysisTotals").innerHTML = `

                <div class="analysis-total-card">

                    <span>Facilities shown</span>

                    <strong>

                        ${num(graphics.length)}

                    </strong>

                </div>

                <div class="analysis-total-card">

                    <span>Radius</span>

                    <strong>

                        ${currentRadius} km

                    </strong>

                </div>

            `;

        } catch (error) {

            console.error(

                "COVERAGE ERROR:",

                error

            );

            if (
                requestId === coverageRequestId &&
                analysisMode === "coverage"
            ) {

                text(

                    "coverageStatus",

                    "Unable to calculate coverage."

                );

            }

        }

    }

    // =====================================================
    // PANEL MANAGEMENT
    // =====================================================

    function showNormalPanel() {

        text(

            "rightPanelHeading",

            "Facility details"

        );

        hide(
            "emptyState",
            false
        );

        hide("facilityDetails");

        hide("analysisDetails");

    }

    function showAnalysisPanel() {

        hide("emptyState");

        hide("facilityDetails");

        hide(
            "analysisDetails",
            false
        );

    }

    function showAnalysisMessage(
        title,
        subtitle
    ) {

        text(
            "rightPanelHeading",
            title
        );

        showAnalysisPanel();

        hide("focusBreakdownControls");

        hide("summaryBlock");

        text(
            "analysisTitle",
            title
        );

        text(
            "analysisSubtitle",
            subtitle
        );

        $("analysisTotals").replaceChildren();

        $("analysisTableContainer").replaceChildren();

    }

    function clearAnalysis() {

        ++catchmentRequestId;

        ++coverageRequestId;

        ++lensRequestId;

        clearTimeout(lensRefreshTimer);

        analysisLayer.removeAll();

        coverageLayer.removeAll();

        if (analysisMode === "catchment") {

            lastCatchmentPoint = null;

            showAnalysisMessage(

                "Catchment Area",

                "Click a point on the map."

            );

        }

        if (analysisMode === "coverage") {

            $("coverageSportSelect").value = "";

            coverageSport = "";

            text(

                "coverageStatus",

                "Select a sport to show coverage."

            );

            showAnalysisMessage(

                "Coverage Gaps",

                "Choose a sport and coverage radius."

            );

        }

        if (analysisMode === "lens") {

            setMode("normal");

        }

    }

    // =====================================================
    // MOBILE PANELS
    // =====================================================

    function openMobilePanel(panel) {

        if (!mobileQuery.matches) {
            return;
        }

        filterPanel.classList.toggle(

            "mobile-open",

            panel === "filters"

        );

        detailsPanel.classList.toggle(

            "mobile-open",

            panel === "details"

        );

        updateMobileAccessibility();

    }

    function closeMobilePanels() {

        filterPanel.classList.remove(

            "mobile-open"

        );

        detailsPanel.classList.remove(

            "mobile-open"

        );

        updateMobileAccessibility();

    }

    function toggleMobilePanel(
        panel,
        element
    ) {

        if (
            element.classList.contains("mobile-open")
        ) {

            closeMobilePanels();

        } else {

            openMobilePanel(panel);

        }

    }

    function updateMobileAccessibility() {

        const isMobile =
            mobileQuery.matches;

        const filtersOpen =

            filterPanel.classList.contains(

                "mobile-open"

            );

        const detailsOpen =

            detailsPanel.classList.contains(

                "mobile-open"

            );

        filterPanel.inert =

            isMobile && !filtersOpen;

        detailsPanel.inert =

            isMobile && !detailsOpen;

        $("mobileFiltersButton").setAttribute(

            "aria-expanded",

            String(filtersOpen)

        );

        $("mobileDetailsButton").setAttribute(

            "aria-expanded",

            String(detailsOpen)

        );

    }

    function setupMobilePanels() {

        $("mobileFiltersButton").onclick = () => {

            toggleMobilePanel(

                "filters",

                filterPanel

            );

        };

        $("mobileDetailsButton").onclick = () => {

            toggleMobilePanel(

                "details",

                detailsPanel

            );

        };

        $("closeFilters").onclick = () => {

            closeMobilePanels();

            $("mobileFiltersButton").focus();

        };

        [

            "normalModeButton",

            "catchmentModeButton",

            "lensModeButton"

        ].forEach(id => {

            $(id).addEventListener(

                "click",

                closeMobilePanels

            );

        });

        $("coverageSportSelect").addEventListener(

            "change",

            closeMobilePanels

        );

        const legendToggle =
            $("legendToggle");

        function toggleLegend() {

            document

                .querySelector(".custom-legend")

                .classList.toggle("expanded");

        }

        legendToggle.setAttribute(

            "tabindex",

            "0"

        );

        legendToggle.setAttribute(

            "role",

            "button"

        );

        legendToggle.addEventListener(

            "click",

            toggleLegend

        );

        legendToggle.addEventListener(

            "keydown",

            event => {

                if (

                    event.key === "Enter" ||

                    event.key === " "

                ) {

                    event.preventDefault();

                    toggleLegend();

                }

            }

        );

        mobileQuery.addEventListener(

            "change",

            () => {

                closeMobilePanels();

                if (
                    listOpen &&
                    mobileQuery.matches
                ) {

                    openMobilePanel("details");

                }

            }

        );

        updateMobileAccessibility();

    }

});
