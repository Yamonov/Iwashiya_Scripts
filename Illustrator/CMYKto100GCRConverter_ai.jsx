#target illustrator

/*
SCRIPTMETA-BEGIN
Script-ID=org.iwashi.CMYKto100GCRConverter_ai
Meta-Default-language=ja
Version=3.1.6
Meta-URL=https://github.com/Yamonov/Iwashiya_Scripts/tree/main/Illustrator
Name=色を変えずにCMYK値を調整
Name[en]=Optimize CMYK Color Separations
Tags=カラー,color,CMYK,製版,prepress,IwashiKit
Author=Murakami Yoshiteru
Release-Date=2026-12-26
Target-App=Illustrator
Edit-Password-SHA256=oS5aCLoTCKedGLZN:3d8282cb048f8c02d5bf1dca0493471b70fda75c2a3131e4cb0c10b4c1688127
Description-BEGIN
[ja]
選択したオブジェクトの見た目をできるだけ保ちながら、CMYKの混色をCMYのうち1〜2版とKに整理します。
オプションを何も指定しなければ、通常の100%GCRで処理します。

■彩度補正
指定した増加率を上限に、彩度を上げます。元の彩度が高い色ほど補正が強くかかります。「低彩度の色の補正を弱める」で、彩度の低い色への効果をさらに抑えられます。

■Kブースト　※暗部がKのみになるため、明るくなることがあります。
通常のGCR変換よりも、K版のみで表現する色の範囲を広げます。
・グレートーンをK版のみにする：ハイライトからシャドウにかけてのグレーをK単色にします。
・暗い低彩度カラーをK版のみにする：暗く、色味の少ない色をK単色にします。
・RGBブラックや黒に近い混色をK100にする：RGB 0/0/0や黒に近い混色をK100%にします。

■変換対象オプション
・指定スウォッチを無視：レジストレーションや特色など、変換したくないスウォッチを指定して処理から除外できます。
・グラデーション（メッシュ含む）を変換しない：CMYK値の変更によるグラデーションの中間色の変化を避けたい場合に使用します。

■後処理オプション　※GCR変換や彩度補正などが終わったあとに、CMYK値を調整します。
・0%と100%に両端をフィット：各版の濃度を、指定した下限値以下なら0%、上限値以上なら100%にします。白になる色は処理しません。
・数値を刻む：各版の濃度を5%または10%刻みで四捨五入します。「白になる色は処理しない」で、四捨五入するとCMYKがすべて0%になる色を除外できます。
・K100の自動墨ノセを回避：変換後にK100%になった塗りや線をK100%＋Y1.01%に変更し、グローバルスウォッチを適用してオーバープリントを解除します。不透明度100%の単色が対象です。

【注意】すべての機能を使用するには、IwashiKitプラグイン 1.0.5以上が必要です。対応するプラグインがない場合は、従来のアルゴリズムの違うJSXのみで処理するため、変換に時間がかかり、精度が下がることがあります。

[en]
This script reduces CMYK mixes to one or two of the C, M and Y plates plus K while preserving the appearance of the selected artwork as closely as possible.
Leave all options off to apply standard 100% GCR.

■ Saturation boost
Increases saturation by up to the selected percentage. More saturated colors receive a stronger boost. Select “Reduce boost for low-chroma colors” to further limit the effect on less saturated colors.

■ K boost
Expands the range of colors reproduced with black ink alone beyond what standard GCR achieves. Dark areas may appear lighter when converted to K only.
- Convert gray tones to K only — Reproduces grays with black ink alone, from highlights to shadows.
- Convert dark, low-saturation colors to K only — Reproduces dark, muted colors with black ink alone.
- Set RGB black and near-blacks to 100% K — Converts RGB 0/0/0 and near-black ink mixes to 100% K.

■ Conversion Targets
- Ignore specified swatches — Select swatches to exclude from conversion, such as Registration and spot colors.
- Skip gradients (including meshes) — Use this option to prevent changes in CMYK values from shifting the intermediate colors in gradients.

■ Post-processing Options
These options adjust CMYK values after GCR, saturation adjustments and other conversion steps are complete.
- Snap ink values to 0% and 100% — Sets each ink value to 0% if it is at or below the lower threshold, or to 100% if it is at or above the upper threshold. Colors that would turn white are left unchanged.
- Round CMYK values — Rounds each ink value to the nearest 5% or 10%. Select “Skip colors that would round to white” to keep the unrounded values if all four would round to 0%.
- Avoid automatic overprint for K100 — Applies a global swatch of 100% K plus 1.01% Y to fills and strokes that end up as 100% K after conversion and turns off overprinting. This applies only to solid colors at 100% opacity.

Note: To use all features, you need version 1.0.5 or later of the IwashiKit plug-in. Without a compatible plug-in, the script runs in JSX alone using a different, older algorithm. Conversion takes longer and may be less accurate.
Description-END
SCRIPTMETA-END
*/

// SCRIPTMETAから表示用バージョンを作る
function readSelfHeaderMeta() {
    if (!$.fileName) return {version: ''};
    var f = new File($.fileName);
    f.encoding = "BINARY";
    if (!f.open("r")) {
        return {version: ''};
    }
    var s = f.read(500);
    f.close();
    s = s.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    return {
        version: (s.match(/^Version=([^\n]+)(?:\n|$)/m) || [])[1] || ""
    };
}

function formatScriptVersionOnly(meta) {
    return meta.version ? "Ver " + meta.version : "";
}

var YamoScriptMeta = readSelfHeaderMeta();
var YamoScriptVersionOnly = formatScriptVersionOnly(YamoScriptMeta);
// var YAMO_LOCALE_OVERRIDE = "en"; // テスト時のみ "ja" または "en" を指定

var UI_TEXT = {
    legacyWarning: { ja: "IwashiKit未使用・変換精度が下がる場合があります", en: "Without IwashiKit, accuracy may be lower." },
    legacyHelp: { ja: "IwashiKit 1.0.0 以上が使えないため、旧方式で変換します。", en: "Using legacy conversion. IwashiKit 1.0.0 or later is unavailable." },
    changedObjects: { ja: "変更したオブジェクト", en: "Changed objects" },
    iwashiKitTime: { ja: "IwashiKit 内の処理時間", en: "Time in IwashiKit" },
    iwashiKitSwatchesChanged: { ja: "文書またはスウォッチ一覧が変わりました。もう一度実行してください。", en: "The document or swatch list changed. Run the script again." },
    iwashiKitApplyReverted: { ja: "書き戻し中にエラーが発生し、変更を取り消しました。", en: "A write error occurred and the changes were reverted." },
    iwashiKitRollbackFailed: { ja: "書き戻し中にエラーが発生し、変更を取り消せませんでした。", en: "A write error occurred and the changes could not be reverted." },
    iwashiKitApplyFailed: { ja: "IwashiKit で変換できませんでした。", en: "IwashiKit could not apply the conversion." },
    progressTitle: { ja: "CMYK値を整理中...", en: "Adjusting CMYK..." },
    progressCancelTitleSuffix: { ja: "（Escでキャンセル）", en: "(Esc to cancel)" },
    scanningSelection: { ja: "対象を調査中...", en: "Checking selection..." },
    scanCancelHelp: { ja: "Escで中止", en: "Esc to cancel" },
    optionsTitle: { ja: "変換オプション", en: "Conversion Options" },
    titleSeparator: { ja: "　｜　", en: " | " },
    targetCount: { ja: "対象数: {count}", en: "Targets: {count}" },
    unsupportedCount: { ja: "（未対応{count}）", en: " (unsupported {count})" },
    targetCountHelp: { ja: "未対応のオブジェクトも含みます。", en: "Includes unsupported objects." },
    info: { ja: "情報", en: "Info" },
    optionGroup: { ja: "オプション", en: "Options" },
    ignoreSpecifiedSwatches: { ja: "指定スウォッチを無視", en: "Ignore specified swatches" },
    ignoreSpecifiedSwatchesHelp: { ja: "指定色を使うオブジェクト全体を除外します。", en: "Skip entire objects using checked swatches." },
    ignoredSwatchList: { ja: "無視するスウォッチ", en: "Swatches to ignore" },
    noLinkedSwatches: { ja: "対象のスウォッチがありません。", en: "No eligible swatches." },
    swatchListReadFailed: { ja: "スウォッチを取得できませんでした。", en: "Could not read the swatches." },
    swatchListPartial: { ja: "取得できなかったスウォッチ: {count}件", en: "Unreadable swatches: {count}" },
    swatchGlobal: { ja: "グローバル", en: "Global color" },
    swatchSpot: { ja: "特色", en: "Spot color" },
    swatchRegistration: { ja: "レジストレーション", en: "Registration" },
    swatchGradient: { ja: "グラデーション", en: "Gradient" },
    ignoredObjects: { ja: "無視件数", en: "Ignored objects" },
    ignoredSwatchesResult: { ja: "選択内での無視スウォッチ", en: "Ignored swatches in selection" },
    estimateTime: { ja: "予測最大時間", en: "Estimated maximum time" },
    estimateHelp: { ja: "色数とキャッシュによる概算です。", en: "Estimate based on colors and cache use." },
    saturationBoost: { ja: "彩度補正", en: "Saturation boost" },
    saturationBoostHelp: { ja: "色相を保ちながら彩度を上げます。", en: "Boost saturation while preserving hue." },
    saturationAmount: { ja: "彩度", en: "Amount" },
    saturationAmountHelp: { ja: "彩度の増加率です。", en: "Target increase." },
    cmyKBalance: { ja: "CMY/Kバランスを調整", en: "Adjust CMY/K balance" },
    cmyKBalanceHelp: { ja: "左はKを減らし、右はKを増やします。", en: "Move left for less K, right for more." },
    allowedColorDifference: { ja: "最大許容色差（⊿E76）", en: "Max color difference (ΔE76)" },
    allowedColorDifferenceHelp: { ja: "暗い色では許容色差が最大2倍になります。", en: "Dark colors allow up to twice the color difference." },
    kBoost: { ja: "Kブースト", en: "K boost" },
    kBoostHelp: { ja: "K＋最大時にグレーをK単色にします。", en: "At maximum K+, convert grays to K only." },
    protectLightColors: { ja: "薄い色を保護", en: "Protect light colors" },
    protectLightColorsHelp: { ja: "K＋側で淡い色の消失を抑えます。", en: "Protect pale colors when increasing K." },
    avoidAutoBlackOverprint: { ja: "K100の自動墨ノセを回避", en: "Avoid automatic overprint for K100" },
    avoidAutoBlackOverprintHelp: { ja: "K100/Y1.01％のスウォッチを作成・再利用し、墨ノセを解除します。", en: "Create or reuse a K100/Y1.01% global swatch and clear overprint." },
    autoBlackOverprintSwatchName: { ja: "自動墨ノセ回避K100", en: "K100 Auto Overprint Avoidance" },
    autoBlackOverprintNotice: {
        ja: "自動墨ノセ処理回避のため、K100オブジェクトをK100/Y1のグローバルスウォッチに登録しました。ノセにしたいものは個別に選択し、K100にしてください。",
        en: "To avoid automatic black overprinting, K100 objects have been assigned to a K100/Y1 global swatch. For objects you want to overprint, select them individually and set them to K100."
    },
    cmyKBalanceSliderHelp: { ja: "中央から離すほど色差を許容します。", en: "Farther from center allows more color shift." },
    cancel: { ja: "キャンセル", en: "Cancel" },
    convertDocumentTitle: { ja: "CMYKへ変換", en: "Convert to CMYK" },
    rgbUnsupported: { ja: "RGBドキュメントは処理できません。", en: "RGB documents cannot be processed." },
    convertDocumentQuestion: { ja: "CMYKへ変換し、処理を続けますか？", en: "Convert to CMYK and continue?" },
    profileInfo: { ja: "プロファイル情報", en: "Profile Information" },
    renderingIntent: { ja: "レンダリングインテント", en: "Rendering Intent" },
    intentPerceptual: { ja: "知覚的", en: "Perceptual" },
    intentRelative: { ja: "相対的な色域を維持", en: "Relative Colorimetric" },
    intentSaturation: { ja: "彩度", en: "Saturation" },
    intentAbsolute: { ja: "絶対的な色域を維持", en: "Absolute Colorimetric" },
    bpcOn: { ja: "黒点補正あり", en: "Black point compensation on" },
    bpcOff: { ja: "黒点補正なし", en: "Black point compensation off" },
    shadowWarning: { ja: "（⚠ シャドウ部が大きく潰れます）", en: " (⚠ Significant shadow detail will be lost.)" },
    documentProfile: { ja: "ドキュメントプロファイル", en: "Document profile" },
    destinationProfile: { ja: "変換先プロファイル", en: "Destination profile" },
    workingProfileSuffix: { ja: "（作業用）", en: " (working space)" },
    convertAndProceed: { ja: "変換して処理する", en: "Convert and Continue" },
    conversionCheckFailed: { ja: "変換前の確認ができなかったため、CMYKへの変換を開始しませんでした。", en: "The pre-conversion check failed. CMYK conversion did not start." },
    conversionProfileFailed: { ja: "カラープロファイルを取得できなかったため、CMYKへの変換を開始しませんでした。", en: "Could not read the color profiles. CMYK conversion did not start." },
    conversionNotApplied: { ja: "CMYKに変換できませんでした。ドキュメントはRGBのままです。", en: "CMYK conversion failed. The document is still in RGB mode." },
    conversionUnverified: { ja: "CMYKへの変換結果を確認できなかったため、GCR処理を中止しました。元のドキュメントのカラーモードを確認してください。", en: "Could not verify CMYK conversion. GCR did not start. Check the original document’s color mode." },
    convertedStopped: { ja: "CMYKへの変換は完了しましたが、エラーが発生したため、GCR処理を中止しました。", en: "The document was converted to CMYK, but an error prevented GCR from starting." },
    convertedSelectionFailed: { ja: "CMYKへの変換は完了しましたが、選択状態を取得できなかったため、GCR処理を中止しました。", en: "The document was converted to CMYK, but the selection could not be read. GCR did not start." },
    convertedNoSelection: { ja: "CMYKへの変換は完了しましたが、何も選択されていないため、GCR処理を中止しました。", en: "The document was converted to CMYK, but nothing is selected. GCR did not start." },
    requireCMYK: { ja: "CMYKドキュメントで実行してください", en: "Run this script in a CMYK document." },
    requireSelection: { ja: "選択してから実行してください", en: "Select objects before running this script." },
    completionTitle: { ja: "変換処理が完了しました", en: "Conversion complete" },
    selectedObjects: { ja: "選択オブジェクト数", en: "Selected objects" },
    selectedObjectsUnit: { ja: "件", en: "objects" },
    updatedColors: { ja: "変更色数", en: "Updated colors" },
    swatchRenameSkipped: { ja: "スウォッチ名の未更新", en: "Swatch names not updated" },
    swatchRenameSkippedHelp: { ja: "名前は変更できませんでした。色は変換済みです。", en: "Colors converted. Names could not be updated." },
    processingTime: { ja: "処理時間", en: "Processing time" },
    processingTimeBreakdown: { ja: "変換 {conversion}\n後処理・画面更新 {cleanup}\n選択 {selection}", en: "Conversion {conversion}\nCleanup and redraw {cleanup}\nSelection {selection}" },
    cacheHitRate: { ja: "キャッシュヒット率", en: "Cache hit rate" },
    skippedCount: { ja: "未適用件数", en: "Skipped items" },
    skippedCountUnit: { ja: "件", en: "items" },
    selectSkippedObjects: { ja: "未適用オブジェクトを選択する", en: "Select unapplied objects" },
    selectSkippedObjectsHelp: { ja: "変換できなかったものを選択します。", en: "Select unconverted objects." },
    skippedObjectsSelected: {
        ja: "未適用オブジェクトを選択しました。分割・拡張が可能なオブジェクトは処理してから、再度実行してください。",
        en: "Unapplied objects were selected. For objects that can be divided or expanded, process them first and run the script again."
    },
    skippedObjectsPartiallySelected: {
        ja: "未適用オブジェクト{total}件のうち{selected}件を選択しました。選択できなかったオブジェクトがあります。",
        en: "Selected {selected} of {total} unapplied objects. Some objects could not be selected."
    },
    secondsUnit: { ja: "秒", en: "sec" },
    timeSeconds: { ja: "約{sec}秒", en: "about {sec} sec" },
    timeMinutes: { ja: "約{min}分", en: "about {min} min" },
    timeMinutesSeconds: { ja: "約{min}分{sec}秒", en: "about {min} min {sec} sec" },
    timeHours: { ja: "約{hour}時間", en: "about {hour} hr" },
    timeHoursMinutes: { ja: "約{hour}時間{min}分", en: "about {hour} hr {min} min" },
    undefinedCMYKPattern: { ja: "未定義のCMYKパターンです: ", en: "Undefined CMYK pattern: " }
};

function currentLocaleCode() {
    var raw = (typeof YAMO_LOCALE_OVERRIDE !== "undefined" ? YAMO_LOCALE_OVERRIDE : "") || $.locale || "";
    raw = String(raw).toLowerCase();
    if (!raw) return "ja";
    return raw.indexOf("ja") === 0 ? "ja" : "en";
}

function uiText(key) {
    var entry = UI_TEXT[key];
    if (!entry) return key;
    var locale = currentLocaleCode();
    return entry[locale] || entry.ja || entry.en || key;
}

function uiFormat(key, values) {
    var s = uiText(key);
    for (var name in values) {
        s = s.replace(new RegExp("\\{" + name + "\\}", "g"), values[name]);
    }
    return s;
}

function saturationBoostDropdownItems() {
    var suffix = currentLocaleCode() === "ja" ? "上げ" : " UP";
    return ['10%' + suffix, '20%' + suffix, '30%' + suffix];
}

//-----------------------------------------------------
// 最小二乗補正
var LS_JACOBIAN_STEP = 1.0; // 数値ヤコビアンの微小ステップ（%）
var LS_LAMBDA = 0.1; // 最小二乗の正則化
var LS_PIVOT_EPS = 1e-12; // 最小二乗の特異判定
var CMY_K_BALANCE_CHANGE_EPS = 0.01; // バランス補正後に再計算する最小変化量

// 直接探索
var DIRECT_REFINE_STEPS = [20, 10, 5, 2, 1];
var DIRECT_CLOSE_REFINE_STEPS = [5, 2, 1];
var DIRECT_CLOSE_INITIAL_SCORE_MAX = 3.0;
var DIRECT_REFINE_PASSES_PER_STEP = 2;
var DIRECT_INTEGER_REFINE_PASSES = 2;
var DIRECT_GRAY_CHROMA_SCALE = 8.0;
var DIRECT_K_DARK_CURVE = 4.5;
var DIRECT_GRAY_CAST_WEIGHT = 0.85;
var DIRECT_NONK_WEIGHT = 24.0;
var DIRECT_UNDER_LIGHTNESS_WEIGHT = 0.35;
var DIRECT_K_ONLY_DARK_L_MAX = 35;
var DIRECT_K_ONLY_DARK_CHROMA_MAX = 8.0;
var DIRECT_K_ONLY_DARK_BASE_DE = 1.5;
var DIRECT_K_ONLY_DARK_CURVE_DE = 8.0;
var DIRECT_K_ONLY_DARK_BASE_EXTRA_DE = 0.8;
var DIRECT_K_ONLY_DARK_CURVE_EXTRA_DE = 8.0;

// キャッシュ精度
var CACHE_KEY_DECIMALS = 1; // CMYKキャッシュキーの丸め桁数
var CACHE_KEY_SCALE = Math.pow(10, CACHE_KEY_DECIMALS);
var CACHE_KEY_MAX = 100 * CACHE_KEY_SCALE;
var CACHE_KEY_BASE = CACHE_KEY_MAX + 1;
var LAB_CACHE_MAX_ENTRIES = 125; // Lab変換キャッシュの件数上限

// 最終丸め
var ZERO_THR = 3; // ≤ ZERO_THR → 0

// CMY/Kバランスオプション（後処理）
var DEFAULT_CMY_K_BALANCE_ENABLED = false;
var DEFAULT_CMY_K_BALANCE_VALUE = 0;
var CMY_K_BALANCE_CURVE = 2.4;
var CMY_K_BALANCE_DE_BASE = 1.5;
var CMY_K_BALANCE_DE_RANGE = 8.5;
var CMY_K_BALANCE_REFINE_PASSES = 4;
var CMY_K_BALANCE_K_REDUCTION_FACTORS = [1.0, 0.75, 0.5, 0.33, 0.2, 0.1, 0.05];
var DEFAULT_K_BOOST_ENABLED = false;
var K_BOOST_AB_DELTA_AT_L100 = 10.0;
var K_BOOST_BALANCE_VALUE = 100;
var DEFAULT_LIGHT_COLOR_PROTECT_ENABLED = false;
var DEFAULT_AVOID_AUTO_BLACK_OVERPRINT_ENABLED = false;
var AUTO_BLACK_OVERPRINT_CMYK = { c: 0, m: 0, y: 1.01, k: 100 };
var AUTO_BLACK_OVERPRINT_MIN_Y = 1;
var AUTO_BLACK_OVERPRINT_CMYK_EPS = 1e-6; // Illustratorが返すCMYK百分率の微小な丸め誤差を許容
var LIGHT_COLOR_PROTECT_L_MIN = 80;
var LIGHT_COLOR_PROTECT_CHROMA_MIN = 2.0;
var LIGHT_COLOR_PROTECT_CMY_REMOVED_MIN = 1.0;
var LIGHT_COLOR_PROTECT_K_REPLACEMENT_RATIO_MAX = 0.15;
var DEFAULT_SATURATION_BOOST_ENABLED = false;
var DEFAULT_SATURATION_BOOST_PCT = 5;
var ESTIMATE_FIXED_SECONDS = 3.2;
var ESTIMATE_UNCACHED_SECONDS_PER_COLOR = 0.0035;
var ESTIMATE_CACHED_SECONDS_PER_COLOR = 0.00021;
var ESTIMATE_ASSUMED_CACHE_RATE = 0.2;
var SATURATION_BOOST_FULL_CHROMA = 20; // C*ab がこの値以上なら指定どおりの彩度補正
var CMY_K_BALANCE_ENABLED = DEFAULT_CMY_K_BALANCE_ENABLED; // ScriptUIで「CMYとKのバランス」がオンのときに有効化
var CMY_K_BALANCE_VALUE = DEFAULT_CMY_K_BALANCE_VALUE; // -100..100、負はCMY寄り、正はK寄り
var K_BOOST_ENABLED = DEFAULT_K_BOOST_ENABLED; // K+最大時、低彩度色をKのみで明度合わせする
var LIGHT_COLOR_PROTECT_ENABLED = DEFAULT_LIGHT_COLOR_PROTECT_ENABLED; // K+側で薄い有彩色のCMY消失を抑える
var AVOID_AUTO_BLACK_OVERPRINT_ENABLED = DEFAULT_AVOID_AUTO_BLACK_OVERPRINT_ENABLED;
var SATURATION_BOOST_ENABLED = DEFAULT_SATURATION_BOOST_ENABLED; // ScriptUIで「彩度補正」がオンのときに有効化
var SATURATION_BOOST_PCT = DEFAULT_SATURATION_BOOST_PCT; // a*, b* をこの割合だけ拡大

var CMYK_CHANNELS = ['c', 'm', 'y', 'k'];
var DIRECT_PATTERN_INFO = {
    K: { pattern: 'K', channelIds: [3], useC: false, useM: false, useY: false },
    C: { pattern: 'C', channelIds: [0, 3], useC: true, useM: false, useY: false },
    M: { pattern: 'M', channelIds: [1, 3], useC: false, useM: true, useY: false },
    Y: { pattern: 'Y', channelIds: [2, 3], useC: false, useM: false, useY: true },
    CM: { pattern: 'CM', channelIds: [0, 1, 3], useC: true, useM: true, useY: false },
    MY: { pattern: 'MY', channelIds: [1, 2, 3], useC: false, useM: true, useY: true },
    YC: { pattern: 'YC', channelIds: [2, 0, 3], useC: true, useM: false, useY: true }
};
var DIRECT_BASE_PATTERN_INFOS = [
    DIRECT_PATTERN_INFO.K,
    DIRECT_PATTERN_INFO.CM,
    DIRECT_PATTERN_INFO.MY,
    DIRECT_PATTERN_INFO.YC
];
var DIRECT_SINGLE_PATTERN_INFOS = [
    DIRECT_PATTERN_INFO.C,
    DIRECT_PATTERN_INFO.M,
    DIRECT_PATTERN_INFO.Y
];
var DIRECT_SINGLE_FALLBACK_DE_MIN = 0.35;
var K_ONLY_SEED = { c: 0, m: 0, y: 0, k: 50 };
var CMY_REFINE_MASKS = [
    { c: true, m: true, y: false, k: false },
    { c: false, m: true, y: true, k: false },
    { c: true, m: false, y: true, k: false }
];
var K_REFINE_MASK = { c: false, m: false, y: false, k: true };
var K_ONLY_REFINE_STEPS = [20, 10, 5, 2, 1];

// 進行状況バー（ScriptUI）: 幅400px、分母は動的に+10%
var gProgress = null;
var gSkipBreakdown = [];
var USER_CANCELLED_ERROR_NAME = "YamoUserCancelled";
var SCAN_STATUS_CHECK_EVERY = 50;
var PROGRESS_STATUS_CHECK_EVERY = 100;
var PROGRESS_CANCEL_CHECK_EVERY_UPDATES = 10;
var COMPLETION_METRIC_LEFT_MIN_WIDTH = 190;
var COMPLETION_METRIC_RIGHT_MIN_WIDTH = 150;
var COMPLETION_SKIPPED_PANEL_MIN_WIDTH = 340;
var COMPLETION_TEXT_PADDING_WIDTH = 34;
var COMPLETION_TEXT_LINE_HEIGHT = 17;
var COMPLETION_TEXT_HEIGHT_PADDING = 6;
var UNSUPPORTED_OBJECT_TYPE_LABELS = {
    BlendItem: { ja: "ブレンド", en: "Blend" },
    MeshItem: { ja: "グラデーションメッシュ", en: "Gradient mesh" },
    RasterItem: { ja: "ラスタ画像", en: "Raster image" },
    PlacedItem: { ja: "配置画像", en: "Placed image" },
    SymbolItem: { ja: "シンボル", en: "Symbol" },
    GraphItem: { ja: "グラフ", en: "Graph" },
    PluginItem: { ja: "プラグイン・特殊オブジェクト（ブレンド等）", en: "Plugin/special object (such as blends)" },
    NonNativeItem: { ja: "非ネイティブオブジェクト", en: "Non-native object" },
    LegacyTextItem: { ja: "旧テキスト", en: "Legacy text" },
    GroupItem: { ja: "グループ（内部取得不可）", en: "Group (contents unavailable)" },
    CompoundPathItem: { ja: "複合パス（内部取得不可）", en: "Compound path (contents unavailable)" },
    TextFrame: { ja: "テキストフレーム（全体の選択が必要）", en: "Text frame (select the entire frame)" },
    RadialRepeat: { ja: "ラジアルリピート", en: "Radial repeat" },
    GridRepeat: { ja: "グリッドリピート", en: "Grid repeat" },
    Symmetry: { ja: "ミラーリピート", en: "Mirror repeat" },
    ConcentricRepeat: { ja: "リピート（種類不明）", en: "Repeat (unknown type)" },
    Unknown: { ja: "種別不明のオブジェクト", en: "Unknown object type" }
};
var SKIP_REASON_LABELS = {
    unsupportedObject: { ja: "未対応オブジェクト", en: "Unsupported objects" },
    unsupportedPaint: { ja: "非対応の塗り・線", en: "Unsupported fill or stroke" },
    readFailed: { ja: "属性・色の取得失敗", en: "Could not read attributes or colors" },
    patternColor: { ja: "パターン", en: "Pattern" },
    nonCMYK: { ja: "非CMYKカラー", en: "Non-CMYK color" },
    noCandidate: { ja: "許容色差内の変換候補なし", en: "No candidate within allowed difference" },
    spotWriteFailed: { ja: "グローバルカラー作成不可", en: "Global color creation failed" },
    gradientWriteFailed: { ja: "グラデーション作成不可", en: "Gradient creation failed" },
    autoBlackOverprintFailed: { ja: "墨ノセ回避色の適用不可", en: "Could not apply the automatic overprint avoidance color" },
    autoBlackOverprintNameConflict: { ja: "墨ノセ回避スウォッチと同名の別の色あり", en: "Another color uses the overprint avoidance swatch name" },
    autoBlackOverprintReadFailed: { ja: "墨ノセ回避スウォッチの確認不可", en: "Could not inspect the overprint avoidance swatch" },
    autoBlackOverprintCreateFailed: { ja: "墨ノセ回避スウォッチの作成不可", en: "Could not create the overprint avoidance swatch" },
    autoBlackOverprintVerifyFailed: { ja: "墨ノセ回避スウォッチのY値確認不可", en: "Could not verify the overprint avoidance swatch's yellow value" },
    overprintWriteFailed: { ja: "オーバープリント解除不可", en: "Could not disable overprint" },
    opacityReadFailed: { ja: "不透明度の確認不可", en: "Opacity could not be checked" },
    colorReadFailed: { ja: "カラー取得不可", en: "Color read failed" },
    colorWriteFailed: { ja: "カラー更新不可", en: "Color update failed" },
    textAttributesReadFailed: { ja: "テキスト属性取得不可", en: "Text attributes unavailable" },
    gradientStopFailed: { ja: "グラデーション停止色取得不可", en: "Gradient stop color failed" },
    fillStateReadFailed: { ja: "塗り情報取得不可", en: "Fill state unavailable" },
    strokeStateReadFailed: { ja: "線情報取得不可", en: "Stroke state unavailable" },
    unknown: { ja: "処理不可", en: "Unprocessable" }
};

function localizedLabel(entry) {
    if (!entry) return "";
    var locale = currentLocaleCode();
    return entry[locale] || entry.ja || entry.en || "";
}

function itemTypeName(item) {
    try {
        if (item && item.typename) return String(item.typename);
    } catch (e) { }
    return "Unknown";
}

function unsupportedObjectTypeLabel(typeName) {
    var label = localizedLabel(UNSUPPORTED_OBJECT_TYPE_LABELS[typeName]);
    if (label) return label;
    return currentLocaleCode() === "ja" ? "未対応オブジェクト（" + typeName + "）" : "Unsupported object (" + typeName + ")";
}

function skipReasonLabel(reason) {
    return localizedLabel(SKIP_REASON_LABELS[reason]) || localizedLabel(SKIP_REASON_LABELS.unknown);
}

function addSkipBreakdownEntry(entries, key, label, count) {
    if (!entries) return;
    count = count || 1;
    for (var i = 0, n = entries.length; i < n; i++) {
        if (entries[i].key === key) {
            entries[i].count += count;
            return;
        }
    }
    entries.push({
        key: key,
        label: label,
        count: count
    });
}

function addSkipBreakdownEntries(target, source) {
    if (!target || !source) return target;
    for (var i = 0, n = source.length; i < n; i++) {
        addSkipBreakdownEntry(target, source[i].key, source[i].label, source[i].count);
    }
    return target;
}

function addUnsupportedBreakdownEntry(entries, item) {
    var typeName = itemTypeName(item);
    addSkipBreakdownEntry(entries, "unsupported:" + typeName, unsupportedObjectTypeLabel(typeName), 1);
}

function resetSkipCount() {
    gSkipBreakdown = [];
}

function countSkip(entry, reason) {
    if (!entry || entry.skipped) return;
    entry.skipped = true;
    if (entry.workList) entry.workList.skipped[entry.workIndex] = true;
    reason = reason || "unknown";
    addSkipBreakdownEntry(gSkipBreakdown, "process:" + reason, skipReasonLabel(reason), 1);
}

function itemUUIDKey(item) {
    try {
        var uuid = item.uuid;
        if (uuid || uuid === 0) return "uuid:" + String(uuid);
    } catch (e) { }
    return null;
}

function addUniqueSelectableItem(items, item, seenKeys, fallbackRefs) {
    if (!item) return false;
    var key = artItemKey(item, fallbackRefs);
    if (seenKeys[key]) return false;
    seenKeys[key] = true;
    items.push(item);
    return true;
}

function artItemKey(item, references) {
    var key = itemUUIDKey(item);
    if (key) return key;
    for (var i = 0; i < references.length; i++) {
        if (references[i] === item) return 'ref:' + i;
    }
    references.push(item);
    return 'ref:' + (references.length - 1);
}

function clearSelection(doc) {
    try {
        doc.selection = null;
    } catch (e) { }
    try {
        app.selection = null;
    } catch (e2) { }
    try {
        app.executeMenuCommand('deselectall');
    } catch (e3) { }
}

function selectItems(doc, items) {
    var selected = 0;
    clearSelection(doc);

    for (var i = 0, n = items ? items.length : 0; i < n; i++) {
        try {
            items[i].selected = true;
            if (items[i].selected) selected++;
        } catch (e2) { }
    }
    return selected;
}

function isEscapeKeyName(keyName) {
    if (!keyName && keyName !== 0) return false;
    keyName = String(keyName).toLowerCase();
    return keyName === 'escape' || keyName === 'esc' || keyName === 'u+001b' || keyName === '27';
}

function attachEscapeCancelHandler(win, requestCancel) {
    try {
        win.addEventListener('keydown', function (ev) {
            if (ev && isEscapeKeyName(ev.keyName || ev.keyIdentifier || ev.key || ev.keyCode || ev.which)) {
                requestCancel();
                try {
                    ev.preventDefault();
                } catch (e) { }
            }
        });
    } catch (e2) { }
}

function isEscapePressed() {
    try {
        var ks = ScriptUI.environment.keyboardState;
        return !!(ks && isEscapeKeyName(ks.keyName || ks.keyIdentifier || ks.key || ks.keyCode || ks.which));
    } catch (e) {
        return false;
    }
}

function makeUserCancelledError() {
    var e = new Error("User cancelled");
    e.name = USER_CANCELLED_ERROR_NAME;
    return e;
}

function isUserCancelledError(e) {
    return e && e.name === USER_CANCELLED_ERROR_NAME;
}

function createProgressBar(initialMax) {
    var cancelled = false;
    var win = new Window('palette', uiText('progressTitle') + ' ' + uiText('progressCancelTitleSuffix'), undefined, {
        closeButton: false
    });
    var bar = win.add('progressbar', undefined, 0, Math.max(1, initialMax | 0));
    bar.preferredSize = [400, 20];
    function requestCancel() {
        cancelled = true;
    }
    attachEscapeCancelHandler(win, requestCancel);
    win.onClose = function () {
        requestCancel();
        return true;
    };
    win.layout.layout(true);
    win.center();
    win.show();
    try {
        win.update();
    } catch (e2) { }
    var state = {
        win: win,
        bar: bar,
        value: 0,
        max: Math.max(1, initialMax | 0),
        updateEvery: PROGRESS_STATUS_CHECK_EVERY,
        nextUpdate: PROGRESS_STATUS_CHECK_EVERY,
        updateCount: 0,
        checkpointCount: 0
    };
    return {
        step: function (n) {
            if (!n) n = 1;
            state.value += n;
            var forceUpdate = false;
            if (state.value > state.max) { // 分母を10%増やす
                state.max = Math.ceil(state.max * 1.10);
                state.bar.maxvalue = state.max;
                forceUpdate = true;
            }
            var shouldUpdate = (forceUpdate || state.value >= state.max || state.value >= state.nextUpdate);
            if (shouldUpdate) {
                while (state.nextUpdate <= state.value) state.nextUpdate += state.updateEvery;
                state.bar.value = Math.min(state.value, state.max);
                state.updateCount++;
                var shouldCheckCancel = (state.updateCount % PROGRESS_CANCEL_CHECK_EVERY_UPDATES) === 0;
                try {
                    state.win.update();
                } catch (e) { }
                if (cancelled) throw makeUserCancelledError();
                if (shouldCheckCancel && isEscapePressed()) requestCancel();
                if (cancelled) throw makeUserCancelledError();
            }
        },
        checkpoint: function () {
            state.checkpointCount++;
            if ((state.checkpointCount % state.updateEvery) !== 0) return;
            try {
                state.win.update();
            } catch (e) { }
            if (isEscapePressed()) requestCancel();
            if (cancelled) throw makeUserCancelledError();
        },
        close: function () {
            try {
                state.win.onClose = null;
            } catch (e) { }
            try {
                state.win.close();
            } catch (e) { }
        }
    };
}

function createStatusWindow(message, width, helpText) {
    var frames = ['●○○', '○●○', '○○●', '○●○'];
    var frameIndex = 0;
    var tickCount = 0;
    var updateEvery = SCAN_STATUS_CHECK_EVERY;
    var updateIntervalMs = 300;
    var lastUpdateMs = nowMs();
    var cancelled = false;
    var win = new Window('palette', '', undefined, {
        closeButton: false,
        borderless: true
    });
    win.alignChildren = 'center';
    var label = win.add('statictext', undefined, message + ' ' + frames[frameIndex]);
    label.preferredSize = [width || 200, 22];
    try {
        label.justify = 'center';
    } catch (e) { }
    if (helpText) {
        var helpLabel = win.add('statictext', undefined, helpText);
        helpLabel.preferredSize = [width || 200, 18];
        try {
            helpLabel.justify = 'center';
        } catch (e2) { }
        try {
            helpLabel.graphics.foregroundColor = helpLabel.graphics.newPen(helpLabel.graphics.PenType.SOLID_COLOR, [0.55, 0.55, 0.55], 1);
        } catch (e3) { }
    }
    function requestCancel() {
        cancelled = true;
    }
    attachEscapeCancelHandler(win, requestCancel);
    win.onClose = function () {
        requestCancel();
        return true;
    };
    win.layout.layout(true);
    win.center();
    win.show();
    try {
        win.update();
    } catch (e4) { }

    return {
        tick: function () {
            tickCount++;
            if ((tickCount % updateEvery) !== 0) return true;
            var t = nowMs();
            if ((t - lastUpdateMs) < updateIntervalMs) return true;
            frameIndex = (frameIndex + 1) % frames.length;
            label.text = message + ' ' + frames[frameIndex];
            lastUpdateMs = t;
            try {
                win.update();
            } catch (e5) { }
            if (isEscapePressed()) requestCancel();
            if (cancelled) throw makeUserCancelledError();
        },
        close: function () {
            try {
                win.onClose = null;
            } catch (e) { }
            try {
                win.close();
            } catch (e) { }
        }
    };
}

function stepProgress(n) {
    if (gProgress) gProgress.step(n || 1);
}

function checkpointProgress() {
    if (gProgress) gProgress.checkpoint();
}

function setControlsEnabled(controls, enabled) {
    for (var i = 0; i < controls.length; i++) {
        controls[i].enabled = enabled;
    }
}

function readDropdownInt(dropdown, fallback) {
    if (!dropdown || !dropdown.selection) return fallback;
    var value = parseInt(dropdown.selection.text, 10);
    return isNaN(value) ? fallback : value;
}

function readSliderInt(slider, fallback) {
    if (!slider) return fallback;
    var value = Math.round(Number(slider.value));
    return isNaN(value) ? fallback : value;
}

function snapToStep(value, step, minValue, maxValue) {
    var n = Number(value);
    if (isNaN(n)) n = 0;
    var snapped = Math.round(n / step) * step;
    if (snapped < minValue) snapped = minValue;
    if (snapped > maxValue) snapped = maxValue;
    return snapped;
}

function dialogVersionText() {
    return String(YamoScriptVersionOnly);
}

function estimateProcessingSeconds(count) {
    var n = Number(count);
    if (isNaN(n) || n < 0) n = 0;
    if (n === 0) return 0;
    var cacheRate = ESTIMATE_ASSUMED_CACHE_RATE;
    if (cacheRate < 0) cacheRate = 0;
    if (cacheRate > 1) cacheRate = 1;
    var perColor = (ESTIMATE_UNCACHED_SECONDS_PER_COLOR * (1 - cacheRate)) +
        (ESTIMATE_CACHED_SECONDS_PER_COLOR * cacheRate);
    return ESTIMATE_FIXED_SECONDS + (n * perColor);
}

function formatEstimatedTime(seconds) {
    var sec = Math.max(0, Math.ceil(seconds));
    if (sec < 60) return uiFormat('timeSeconds', { sec: sec });

    var min = Math.floor(sec / 60);
    var rest = sec % 60;
    if (min < 60) {
        return rest > 0 ?
            uiFormat('timeMinutesSeconds', { min: min, sec: rest }) :
            uiFormat('timeMinutes', { min: min });
    }

    var hour = Math.floor(min / 60);
    var restMin = min % 60;
    return restMin > 0 ?
        uiFormat('timeHoursMinutes', { hour: hour, min: restMin }) :
        uiFormat('timeHours', { hour: hour });
}

function setStaticTextRed(st) {
    try {
        st.graphics.foregroundColor = st.graphics.newPen(st.graphics.PenType.SOLID_COLOR, [1, 0, 0], 1);
    } catch (e) { }
}

function setStaticTextMuted(st) {
    try {
        st.graphics.foregroundColor = st.graphics.newPen(st.graphics.PenType.SOLID_COLOR, [0.55, 0.55, 0.55], 1);
    } catch (e) { }
}

function setControlBold(control) {
    var fontName = "dialog";
    var fontSize = 12;
    try {
        var font = control.graphics.font;
        fontName = font && font.name ? font.name : fontName;
        fontSize = font && font.size ? font.size : fontSize;
    } catch (e) { }
    try {
        if (ScriptUI.FontStyle && ScriptUI.FontStyle.BOLD) {
            control.graphics.font = ScriptUI.newFont(fontName, ScriptUI.FontStyle.BOLD, fontSize);
            return;
        }
    } catch (e2) { }
    try {
        control.graphics.font = ScriptUI.newFont(fontName, "bold", fontSize);
        return;
    } catch (e3) { }
    try {
        control.graphics.font = ScriptUI.newFont(fontName, "BOLD", fontSize);
        return;
    } catch (e4) { }
    try {
        control.graphics.font = ScriptUI.newFont("dialog", "bold", fontSize);
    } catch (e5) { }
}

// 「変換オプション」ダイアログ
function formatTargetCountText(targetCount, unsupportedCount) {
    var s = uiFormat('targetCount', { count: targetCount });
    if (unsupportedCount > 0) {
        s += uiFormat('unsupportedCount', { count: unsupportedCount });
    }
    return s;
}

function swatchKindLabel(kind) {
    var keys = { global: 'swatchGlobal', spot: 'swatchSpot', registration: 'swatchRegistration', gradient: 'swatchGradient' };
    return uiText(keys[kind]);
}

function swatchPreviewRGB(color, cache) {
    var type = String(color.typename);
    var tint = 1;
    if (type === 'SpotColor') {
        tint = clamp01(color.tint / 100);
        color = color.spot.color;
        type = String(color.typename);
    }
    var values;
    var space;
    if (type === 'CMYKColor') {
        values = [color.cyan, color.magenta, color.yellow, color.black];
    } else if (type === 'LabColor') {
        values = [color.l, color.a, color.b];
        space = ImageColorSpace.LAB;
    } else if (type === 'GrayColor') {
        values = [color.gray];
    } else if (type === 'RGBColor') {
        values = [color.red, color.green, color.blue];
    } else {
        throw new Error('Preview color unavailable');
    }
    var key = type + ':' + values.join(',') + ':' + tint;
    if (cache[key]) return cache[key];
    for (var v = 0; v < values.length; v++) {
        if (typeof values[v] !== 'number' || !isFinite(values[v])) throw new Error('Invalid preview components');
    }
    var rgb;
    // 識別用の色玉は簡易計算とし、CMYKとグレーの表示だけのためにCMMを呼ばない。
    // 本体の色変換は、このプレビュー処理とは別に従来どおり行う。
    if (type === 'CMYKColor') {
        var ink = 1 - clamp01(values[3] / 100);
        rgb = [255 * (1 - clamp01(values[0] / 100)) * ink,
            255 * (1 - clamp01(values[1] / 100)) * ink,
            255 * (1 - clamp01(values[2] / 100)) * ink];
    } else if (type === 'GrayColor') {
        var gray = 255 * (1 - clamp01(values[0] / 100));
        rgb = [gray, gray, gray];
    } else if (type === 'RGBColor') {
        rgb = values;
    } else {
        rgb = app.convertSampleColor(space, values, ImageColorSpace.RGB, ColorConvertPurpose.defaultpurpose);
    }
    var result = [];
    for (var i = 0; i < 3; i++) {
        if (typeof rgb[i] !== 'number' || !isFinite(rgb[i])) throw new Error('Invalid RGB preview');
        result.push(clamp01(rgb[i] / 255) * tint + 1 - tint);
    }
    result.push(1);
    cache[key] = result;
    return result;
}

function swatchPreviewColors(entry, cache) {
    try {
        if (entry.kind !== 'gradient') {
            return { kind: 'solid', colors: [swatchPreviewRGB(entry.reference.color, cache)] };
        }
        var stops = entry.reference.gradientStops;
        var samples = [];
        for (var i = 0; i < stops.length; i++) {
            var stop = stops[i];
            var rgb = swatchPreviewRGB(stop.color, cache);
            var ramp = stop.rampPoint;
            var opacity = stop.opacity;
            if (typeof ramp !== 'number' || !isFinite(ramp) || typeof opacity !== 'number' || !isFinite(opacity)) {
                throw new Error('Gradient preview attributes unavailable');
            }
            samples.push({ position: ramp / 100, color: [rgb[0], rgb[1], rgb[2], clamp01(opacity / 100)] });
        }
        if (samples.length < 2) throw new Error('Gradient preview unavailable');
        samples.sort(function (a, b) { return a.position - b.position; });
        var colors = [];
        var index = 0;
        for (var x = 0; x < 15; x++) {
            var position = x / 14;
            while (index + 1 < samples.length && position > samples[index + 1].position) index++;
            var first = samples[index];
            var last = samples[Math.min(index + 1, samples.length - 1)];
            var distance = last.position - first.position;
            var amount = distance > 0 ? clamp01((position - first.position) / distance) : 0;
            var color = [];
            for (var channel = 0; channel < 4; channel++) {
                color.push(first.color[channel] * (1 - amount) + last.color[channel] * amount);
            }
            colors.push(color);
        }
        return { kind: 'gradient', colors: colors };
    } catch (e) {
        return { kind: 'unknown', colors: [] };
    }
}

function decodeIwashiKitSwatchPreview(hex, kind) {
    if (kind === 'registration') return { kind: 'registration', colors: [] };
    var samples = kind === 'gradient' ? 15 : 1;
    if (hex.length !== samples * 8 || !/^[0-9a-f]+$/.test(hex)) {
        return { kind: 'unknown', colors: [] };
    }
    var colors = [];
    for (var i = 0; i < hex.length; i += 8) {
        var color = [];
        for (var channel = 0; channel < 8; channel += 2) {
            color.push(parseInt(hex.substr(i + channel, 2), 16) / 255);
        }
        colors.push(color);
    }
    return { kind: samples === 1 ? 'solid' : 'gradient', colors: colors };
}

function createSwatchPreviewPNG(preview) {
    // 15pxのRGBA画像をメモリ上で生成する。PNGのIDATは非圧縮DEFLATEを使う。
    var size = 15;
    var bytes = new Array(size * (size * 4 + 1));
    var byteIndex = 0;
    var borderColor = [0.5, 0.5, 0.5, 1];
    var darkColor = [0.4, 0.4, 0.4, 1];
    var lightColor = [0.88, 0.88, 0.88, 1];
    for (var y = 0; y < size; y++) {
        bytes[byteIndex++] = 0;
        for (var x = 0; x < size; x++) {
            var dx = x + 0.5 - size / 2;
            var dy = y + 0.5 - size / 2;
            var distance = Math.sqrt(dx * dx + dy * dy);
            var alpha = clamp01(7 - distance);
            var color;
            if (preview.kind === 'registration') {
                // Keep the target legible against both light and dark list backgrounds.
                alpha = 1;
                var ink = dx === 0 || dy === 0 ? 1 : clamp01(1.2 - Math.abs(distance - 5));
                color = [1 - ink, 1 - ink, 1 - ink, 1];
            } else if (distance > 5.8) color = borderColor;
            else if (preview.kind === 'solid') color = preview.colors[0];
            else if (preview.kind === 'gradient') color = preview.colors[x];
            else {
                color = Math.abs(x - y) < 1 ? darkColor : lightColor;
            }
            for (var c = 0; c < 3; c++) bytes[byteIndex++] = Math.round(clamp01(color[c]) * 255);
            bytes[byteIndex++] = Math.round(alpha * clamp01(color[3]) * 255);
        }
    }
    var data = '';
    var adlerA = 1;
    var adlerB = 0;
    for (var b = 0; b < bytes.length; b++) {
        data += String.fromCharCode(bytes[b]);
        adlerA = (adlerA + bytes[b]) % 65521;
        adlerB = (adlerB + adlerA) % 65521;
    }
    function uint32(value) {
        return String.fromCharCode((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
    }
    if (!swatchPreviewCRCTable) {
        swatchPreviewCRCTable = [];
        for (var t = 0; t < 256; t++) {
            var value = t;
            for (var bit = 0; bit < 8; bit++) value = (value & 1) ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
            swatchPreviewCRCTable[t] = value;
        }
    }
    function chunk(type, content) {
        var payload = type + content;
        var crc = -1;
        for (var i = 0; i < payload.length; i++) {
            crc = (crc >>> 8) ^ swatchPreviewCRCTable[(crc ^ payload.charCodeAt(i)) & 255];
        }
        return uint32(content.length) + payload + uint32((crc ^ -1) >>> 0);
    }
    var length = data.length;
    var complement = 65535 - length;
    var compressed = '\x78\x01\x01' + String.fromCharCode(length & 255, length >>> 8, complement & 255, complement >>> 8) +
        data + uint32((adlerB << 16) | adlerA);
    return '\x89PNG\r\n\x1a\n' + chunk('IHDR', uint32(size) + uint32(size) + '\x08\x06\x00\x00\x00') +
        chunk('IDAT', compressed) + chunk('IEND', '');
}

function swatchPreviewImage(preview) {
    if (!preview) return null;
    if (!preview.image && typeof preview.png === 'string') preview.image = ScriptUI.newImage(preview.png);
    return preview.image || null;
}

function createSwatchList(parent, entries, width, height, checkable, showKind) {
    var rowHeight = checkable ? 24 : 22;
    var checkWidth = 32;
    var kindWidth = 104;
    var contentWidth = Math.max(80, width - 24);
    var columnWidths = [];
    if (checkable) columnWidths.push(checkWidth);
    columnWidths.push(Math.max(80, contentWidth - (checkable ? checkWidth : 0) - (showKind ? kindWidth : 0)));
    if (showKind) columnWidths.push(kindWidth);
    var properties = {
        numberOfColumns: columnWidths.length,
        showHeaders: false,
        columnWidths: columnWidths
    };
    var list = parent.add('listbox', undefined, [], properties);
    list.alignment = ['fill', 'top'];
    list.preferredSize = [width, height];
    list.minimumSize = [width, height];
    list.maximumSize = [width, height];
    if (checkable) {
        try {
            var listFont = list.graphics.font;
            var listFontName = listFont && (listFont.family || listFont.name) || 'dialog';
            var listFontSize = listFont && Number(listFont.size) || 12;
            list.graphics.font = ScriptUI.newFont(listFontName, 'REGULAR', Math.max(14, listFontSize));
        } catch (fontError) { }
    }
    list.itemSize = [width - 20, rowHeight];
    var colorCache = {};
    var imageCache = {};
    var updatingSelection = false;
    var keyboardSelection = false;
    var lastIndex = -1;
    var checkInputEnabled = checkable;
    var spaceHeld = false;
    var spaceIndex = -1;
    var spaceValue = false;

    function checkText(ignored) {
        // 小さく表示されやすい投票欄の字形を避け、輪郭と塗りで状態を区別する。
        return '  ' + (ignored ? '\u25A0' : '\u25A1');
    }

    function previewFor(entry) {
        if (entry.preview) return entry.preview;
        var preview;
        if (typeof entry.previewHex === 'string') {
            preview = decodeIwashiKitSwatchPreview(entry.previewHex, entry.kind);
        } else {
            if (!entry.reference) return null;
            preview = swatchPreviewColors(entry, colorCache);
        }
        entry.previewKind = preview.kind;
        var key = preview.kind;
        for (var p = 0; p < preview.colors.length; p++) key += ':' + preview.colors[p].join(',');
        try {
            if (!imageCache[key]) imageCache[key] = { key: key, png: createSwatchPreviewPNG(preview), image: null };
            entry.preview = imageCache[key];
        } catch (imageError) { }
        return entry.preview || null;
    }

    for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        var displayName = entry.kind === 'registration' ? uiText('swatchRegistration') : entry.name;
        var item = list.add('item', checkable ? checkText(entry.ignored) : displayName);
        var label = checkable ? item.subItems[0] : item;
        if (checkable) label.text = displayName;
        if (showKind && entry.kind !== 'registration') item.subItems[checkable ? 1 : 0].text = swatchKindLabel(entry.kind);
        try { label.image = swatchPreviewImage(previewFor(entry)); } catch (imageError) { }
    }

    function selectedItem() {
        var item = list.selection;
        return item && typeof item.index === 'number' && item.index >= 0 && item.index < entries.length ? item : null;
    }

    function activeItem() {
        return selectedItem() || (lastIndex >= 0 && lastIndex < entries.length ? list.items[lastIndex] : null);
    }

    function clearSelection() {
        updatingSelection = true;
        try { list.selection = null; }
        finally { updatingSelection = false; }
    }

    function cancelPendingCheck() {
        // 押下中のSpaceは解放まで保持し、フォーカス復帰後のリピートでも再開しない。
        spaceIndex = -1;
        keyboardSelection = false;
    }

    function releaseSpace() {
        spaceHeld = false;
        spaceIndex = -1;
    }

    var ignoredCount = 0;
    for (var n = 0; n < entries.length; n++) if (entries[n].ignored) ignoredCount++;
    function updateCount() {
        if (list.onIgnoredCount) list.onIgnoredCount(ignoredCount);
    }
    function setIgnored(item, value) {
        if (!checkInputEnabled || !item) return false;
        var entry = entries[item.index];
        value = !!value;
        if (!entry || !!entry.ignored === value) return false;
        updatingSelection = true;
        try {
            item.text = checkText(value);
            entry.ignored = value;
            ignoredCount += value ? 1 : -1;
            updateCount();
        } finally { updatingSelection = false; }
        return true;
    }

    list.onChange = function () {
        if (updatingSelection || (checkable && !checkInputEnabled)) return;
        var fromKeyboard = keyboardSelection || (spaceHeld && spaceIndex >= 0);
        keyboardSelection = false;
        var item = selectedItem();
        lastIndex = item ? item.index : -1;
        if (!checkable) list.helpTip = item ? item.text : '';
        if (spaceIndex >= 0 && (!item || item.index !== spaceIndex)) cancelPendingCheck();
        if (checkable && item && !fromKeyboard) {
            // 通常クリックで届く選択通知を使う。同じ行の再クリックに備えて選択を解除する。
            setIgnored(item, !entries[item.index].ignored);
            clearSelection();
        }
    };

    if (checkable) {
        function isSpaceEvent(event) {
            var key = String(event.keyName || event.keyIdentifier || '');
            return key === 'Space' || key === 'U+0020' || key === ' ';
        }
        function hasModifiers(event) {
            return event.shiftKey || event.ctrlKey || event.altKey || event.metaKey;
        }
        function isMoveKey(key) {
            return key === 'Up' || key === 'Down' || key === 'PageUp' || key === 'PageDown';
        }
        // 対象自身のcaptureではなく、実機で通知を確認した親Windowでキーを受ける。
        var ownerWindow = list.window;
        ownerWindow.addEventListener('keydown', function (event) {
            if (!checkInputEnabled) return;
            var key = String(event.keyName || event.keyIdentifier || '');
            if (event.target !== list) {
                if (key === 'Tab') { cancelPendingCheck(); keyboardSelection = true; }
                return;
            }
            if (!isSpaceEvent(event) || hasModifiers(event)) {
                cancelPendingCheck();
                keyboardSelection = true;
                if (isMoveKey(key) && !selectedItem() && lastIndex >= 0) {
                    updatingSelection = true;
                    try { list.selection = list.items[lastIndex]; }
                    finally { updatingSelection = false; }
                }
                return;
            }
            event.preventDefault();
            keyboardSelection = true;
            if (spaceHeld) return;
            spaceHeld = true;
            var item = activeItem();
            spaceIndex = item ? item.index : -1;
            spaceValue = item ? !entries[item.index].ignored : false;
        }, true);
        ownerWindow.addEventListener('keyup', function (event) {
            if (!isSpaceEvent(event)) {
                keyboardSelection = false;
                return;
            }
            keyboardSelection = false;
            if (!checkInputEnabled || event.target !== list || hasModifiers(event)) { releaseSpace(); return; }
            event.preventDefault();
            if (!spaceHeld || spaceIndex < 0) { releaseSpace(); return; }
            var item = activeItem();
            var apply = item && item.index === spaceIndex;
            var value = spaceValue;
            releaseSpace();
            if (apply) {
                setIgnored(item, value);
                lastIndex = item.index;
                clearSelection();
            }
        }, true);
        list.onDeactivate = cancelPendingCheck;
        // 親パネルを閉じる場合も、選択状態を変えずに入力だけを取り消す。
        list.cancelPendingCheck = cancelPendingCheck;
        list.loadIgnored = function (matches) {
            cancelPendingCheck();
            updatingSelection = true;
            try {
                ignoredCount = 0;
                for (var j = 0; j < entries.length; ++j) {
                    var entry = entries[j], checked = !!matches['#' + entry.key];
                    if (checked) ++ignoredCount;
                    if (checked === !!entry.ignored) continue;
                    list.items[j].text = checkText(checked);
                    entry.ignored = checked;
                }
                updateCount();
            } finally { updatingSelection = false; }
        };
        list.setCheckInputEnabled = function (enabled) {
            checkInputEnabled = !!enabled;
            cancelPendingCheck();
        };
    }
    // スクロール・選択・描画は標準ListBoxに任せ、再描画の回避処理を加えない。
    return list;
}

function showSwatchCount(check, base, count) {
    var digits = String(count);
    if (currentLocaleCode() === 'ja') {
        digits = digits.replace(/[0-9]/g, function (d) { return String.fromCharCode(65296 + Number(d)); });
        check.text = base + '（' + digits + '件）';
    } else check.text = base + ' (' + digits + ')';
}

function createIgnoredSwatchList(panel, catalog, width, height) {
    panel.orientation = 'column';
    panel.alignChildren = ['fill', 'top'];
    panel.margins = [10, 20, 10, 10];
    panel.spacing = 6;
    var message = '';
    if (catalog.failed) message = uiText('swatchListReadFailed');
    else if (catalog.entries.length === 0) message = uiText('noLinkedSwatches');
    else if (catalog.failures > 0) message = uiFormat('swatchListPartial', { count: catalog.failures });
    if (message) {
        var status = panel.add('statictext', undefined, message, { multiline: true });
        status.preferredSize = [width - 20, 34];
    }
    if (catalog.entries.length === 0) return null;
    return createSwatchList(panel, catalog.entries, width - 20, height - 34 - (message ? 40 : 0), true, true);
}

function showConvertOptionsDialog(stats, doc, useIwashiKit) {
    if (useIwashiKit) return iwashiKitOptions.show(IwashiKitGCRBridge.listIgnoredSwatches);
    var dialogMinWidth = 280;
    var dlg = new Window('dialog', uiText('optionsTitle'));
    var columnSpacing = dlg.spacing;
    dlg.orientation = 'row';
    dlg.alignChildren = ['left', 'top'];
    dlg.spacing = 0;
    dlg.preferredSize.width = dialogMinWidth;
    var leftColumn = dlg.add('group');
    leftColumn.orientation = 'column';
    leftColumn.alignChildren = 'fill';
    leftColumn.alignment = ['left', 'top'];
    leftColumn.margins = 0;
    leftColumn.spacing = columnSpacing;

    var optionPanelWidth = dialogMinWidth - 36;
    var optionPanelMargins = [8, 18, 28, 14];
    var infoPanelMargins = [8, 18, 8, 14];
    var optionDropdownWidth = 54;
    var balanceSideLabelWidth = 36;
    var balanceSliderWidth = 146;
    var balanceSliderStep = 50;
    var allowedColorDifferenceLabelExtraWidth = 72;
    var balanceOptionIndent = balanceSideLabelWidth - 18;

    var satPanel = leftColumn.add('panel', undefined, uiText('saturationBoost'));
    satPanel.alignment = 'fill';
    satPanel.alignChildren = ['left', 'center'];
    satPanel.orientation = 'column';
    satPanel.preferredSize.width = optionPanelWidth;
    satPanel.margins = optionPanelMargins;
    satPanel.helpTip = uiText('saturationBoostHelp');

    var satGroup = satPanel.add('group');
    satGroup.orientation = 'row';
    satGroup.alignment = 'left';
    satGroup.alignChildren = ['left', 'center'];
    satGroup.margins = 0;
    satGroup.spacing = 8;
    var chkSatBoost = satGroup.add('checkbox', undefined, uiText('saturationAmount'));
    chkSatBoost.value = false;
    chkSatBoost.helpTip = uiText('saturationBoostHelp');
    var satDropdownGroup = satGroup.add('group');
    satDropdownGroup.orientation = 'row';
    satDropdownGroup.alignChildren = ['left', 'center'];
    satDropdownGroup.margins = [0, -4, 0, 0];
    var ddSat = satDropdownGroup.add('dropdownlist', undefined, saturationBoostDropdownItems());
    ddSat.preferredSize.width = optionDropdownWidth + 30;
    ddSat.preferredSize.height = 20;
    ddSat.selection = 0; // デフォルトは 10%
    ddSat.helpTip = uiText('saturationAmountHelp');
    var satToggleTargets = [ddSat];

    var balancePanel = leftColumn.add('panel', undefined, uiText('cmyKBalance'));
    balancePanel.alignment = 'fill';
    balancePanel.orientation = 'column';
    balancePanel.alignChildren = ['left', 'center'];
    balancePanel.preferredSize.width = optionPanelWidth;
    balancePanel.margins = optionPanelMargins;
    balancePanel.spacing = 4;
    balancePanel.helpTip = uiText('cmyKBalanceHelp');

    var balanceDetailGroup = balancePanel.add('group');
    balanceDetailGroup.orientation = 'row';
    balanceDetailGroup.alignChildren = ['left', 'center'];
    balanceDetailGroup.margins = 0;
    balanceDetailGroup.spacing = 4;
    var labelCMYSide = balanceDetailGroup.add('statictext', undefined, 'K-');
    labelCMYSide.preferredSize.width = balanceSideLabelWidth;
    labelCMYSide.justify = 'right';
    var sliderCMYKBalance = balanceDetailGroup.add('slider', undefined, DEFAULT_CMY_K_BALANCE_VALUE, -100, 100);
    sliderCMYKBalance.preferredSize.width = balanceSliderWidth;
    sliderCMYKBalance.helpTip = uiText('cmyKBalanceSliderHelp');
    function snapCMYKBalanceSlider() {
        sliderCMYKBalance.value = snapToStep(sliderCMYKBalance.value, balanceSliderStep, -100, 100);
        updateBalanceToleranceDisplay();
    }
    sliderCMYKBalance.onChanging = snapCMYKBalanceSlider;
    sliderCMYKBalance.onChange = snapCMYKBalanceSlider;
    var labelKSide = balanceDetailGroup.add('statictext', undefined, 'K+');
    labelKSide.preferredSize.width = 18;
    labelKSide.justify = 'left';
    var balanceToleranceGroup = balancePanel.add('group');
    balanceToleranceGroup.orientation = 'row';
    balanceToleranceGroup.alignChildren = ['left', 'center'];
    balanceToleranceGroup.margins = 0;
    balanceToleranceGroup.spacing = 4;
    balanceToleranceGroup.add('statictext', [0, 0, balanceSideLabelWidth, 14], '');
    var balanceToleranceScaleGroup = balanceToleranceGroup.add('group');
    balanceToleranceScaleGroup.orientation = 'row';
    balanceToleranceScaleGroup.alignChildren = ['fill', 'center'];
    balanceToleranceScaleGroup.preferredSize.width = balanceSliderWidth;
    balanceToleranceScaleGroup.spacing = 0;
    balanceToleranceScaleGroup.margins = 0;
    balanceToleranceScaleGroup.helpTip = uiText('allowedColorDifferenceHelp');
    var balanceToleranceValues = ['10', '3.5', '0', '3.5', '10'];
    var balanceToleranceLabelWidths = [18, 27, 14, 27, 18];
    var balanceToleranceGapWidths = [5, 16, 16, 5];
    var balanceToleranceDisplayTargets = [];
    for (var ti = 0; ti < balanceToleranceValues.length; ti++) {
        var labelToleranceValue = balanceToleranceScaleGroup.add('statictext', undefined, balanceToleranceValues[ti]);
        labelToleranceValue.preferredSize.width = balanceToleranceLabelWidths[ti];
        labelToleranceValue.justify = ti === 0 ? 'left' : (ti === balanceToleranceValues.length - 1 ? 'right' : 'center');
        labelToleranceValue.helpTip = uiText('allowedColorDifferenceHelp');
        balanceToleranceDisplayTargets.push(labelToleranceValue);
        if (ti < balanceToleranceGapWidths.length) {
            balanceToleranceScaleGroup.add('statictext', [0, 0, balanceToleranceGapWidths[ti], 14], '');
        }
    }

    var toleranceLabelGroup = balancePanel.add('group');
    toleranceLabelGroup.orientation = 'row';
    toleranceLabelGroup.alignChildren = ['left', 'center'];
    toleranceLabelGroup.margins = 0;
    toleranceLabelGroup.spacing = 4;
    toleranceLabelGroup.add('statictext', [0, 0, balanceSideLabelWidth - (allowedColorDifferenceLabelExtraWidth / 2), 14], '');
    var labelAllowedColorDifference = toleranceLabelGroup.add('statictext', undefined, uiText('allowedColorDifference'));
    labelAllowedColorDifference.preferredSize.width = balanceSliderWidth + allowedColorDifferenceLabelExtraWidth;
    labelAllowedColorDifference.justify = 'center';
    labelAllowedColorDifference.helpTip = uiText('allowedColorDifferenceHelp');
    balanceToleranceDisplayTargets.push(labelAllowedColorDifference);

    var kBoostGroup = balancePanel.add('group');
    kBoostGroup.orientation = 'row';
    kBoostGroup.alignment = 'left';
    kBoostGroup.alignChildren = ['left', 'center'];
    kBoostGroup.margins = [0, 6, 0, 0];
    kBoostGroup.spacing = 4;
    kBoostGroup.helpTip = uiText('kBoostHelp');
    kBoostGroup.add('statictext', [0, 0, balanceOptionIndent, 14], '');
    var chkKBoost = kBoostGroup.add('checkbox', undefined, uiText('kBoost'));
    chkKBoost.alignment = ['left', 'center'];
    chkKBoost.value = false;
    chkKBoost.helpTip = uiText('kBoostHelp');

    var protectLightColorsGroup = balancePanel.add('group');
    protectLightColorsGroup.orientation = 'row';
    protectLightColorsGroup.alignment = 'left';
    protectLightColorsGroup.alignChildren = ['left', 'center'];
    protectLightColorsGroup.margins = [0, 2, 0, 0];
    protectLightColorsGroup.spacing = 4;
    protectLightColorsGroup.helpTip = uiText('protectLightColorsHelp');
    protectLightColorsGroup.add('statictext', [0, 0, balanceOptionIndent, 14], '');
    var chkProtectLightColors = protectLightColorsGroup.add('checkbox', undefined, uiText('protectLightColors'));
    chkProtectLightColors.alignment = ['left', 'center'];
    chkProtectLightColors.value = false;
    chkProtectLightColors.helpTip = uiText('protectLightColorsHelp');

    function updateBalanceToleranceDisplay() {
        var balanceValue = snapToStep(readSliderInt(sliderCMYKBalance, 0), balanceSliderStep, -100, 100);
        var isActive = balanceValue !== 0;
        var enableKBoost = balanceValue === K_BOOST_BALANCE_VALUE;
        var enableProtectLightColors = balanceValue > 0;
        setControlsEnabled(balanceToleranceDisplayTargets, isActive);
        chkKBoost.enabled = enableKBoost;
        if (!enableKBoost) chkKBoost.value = false;
        chkProtectLightColors.enabled = enableProtectLightColors;
        if (!enableProtectLightColors) chkProtectLightColors.value = false;
    }

    function updateEnabled() {
        setControlsEnabled(satToggleTargets, chkSatBoost.value);
    }
    chkSatBoost.onClick = updateEnabled;

    // 変換後の色処理と未適用オブジェクト選択オプション
    var optionPanel = leftColumn.add('panel', undefined, uiText('optionGroup'));
    optionPanel.alignment = 'fill';
    optionPanel.orientation = 'column';
    optionPanel.alignChildren = ['left', 'center'];
    optionPanel.preferredSize.width = optionPanelWidth;
    optionPanel.margins = infoPanelMargins;
    optionPanel.spacing = 2;

    var chkAvoidAutoBlackOverprint = optionPanel.add('checkbox', undefined, uiText('avoidAutoBlackOverprint'));
    chkAvoidAutoBlackOverprint.alignment = ['left', 'center'];
    chkAvoidAutoBlackOverprint.value = DEFAULT_AVOID_AUTO_BLACK_OVERPRINT_ENABLED;
    chkAvoidAutoBlackOverprint.helpTip = uiText('avoidAutoBlackOverprintHelp');

    var skippedObjectsOptionGroup = optionPanel.add('group');
    skippedObjectsOptionGroup.orientation = 'row';
    skippedObjectsOptionGroup.alignment = 'fill';
    skippedObjectsOptionGroup.alignChildren = ['left', 'center'];
    skippedObjectsOptionGroup.preferredSize.width = optionPanelWidth - 32;
    skippedObjectsOptionGroup.margins = 0;
    skippedObjectsOptionGroup.helpTip = uiText('selectSkippedObjectsHelp');
    var chkSelectSkippedObjects = skippedObjectsOptionGroup.add('checkbox', undefined, uiText('selectSkippedObjects'));
    chkSelectSkippedObjects.alignment = ['left', 'center'];
    chkSelectSkippedObjects.value = true;
    chkSelectSkippedObjects.helpTip = uiText('selectSkippedObjectsHelp');

    var chkIgnoreSwatches = optionPanel.add('checkbox', undefined, uiText('ignoreSpecifiedSwatches'));
    chkIgnoreSwatches.alignment = ['left', 'center'];
    var ignoreLabel = chkIgnoreSwatches.text;
    chkIgnoreSwatches.preferredSize.width = 306;
    function updateIgnoredCount(count) { showSwatchCount(chkIgnoreSwatches, ignoreLabel, count); }
    updateIgnoredCount(0);
    chkIgnoreSwatches.value = false;
    chkIgnoreSwatches.helpTip = uiText('ignoreSpecifiedSwatchesHelp');

    var infoPanel = leftColumn.add('panel', undefined, uiText('info'));
    infoPanel.alignment = 'fill';
    infoPanel.orientation = 'column';
    infoPanel.alignChildren = ['left', 'center'];
    infoPanel.preferredSize.width = optionPanelWidth;
    infoPanel.margins = infoPanelMargins;
    infoPanel.spacing = 2;

    var infoStack = infoPanel.add('group');
    infoStack.orientation = 'column';
    infoStack.alignment = 'fill';
    infoStack.alignChildren = ['left', 'center'];
    infoStack.spacing = 2;
    infoStack.margins = 0;
    infoStack.preferredSize.width = optionPanelWidth - 32;

    var targetCount = stats.selectedObjectCount + stats.unsupportedObjectCount;
    var targetGroup = infoStack.add('group');
    targetGroup.orientation = 'row';
    targetGroup.alignment = 'fill';
    targetGroup.alignChildren = ['left', 'center'];
    targetGroup.preferredSize.width = optionPanelWidth - 32;
    targetGroup.margins = 0;
    var targetCountText = targetGroup.add('statictext', undefined, formatTargetCountText(targetCount, stats.unsupportedObjectCount));
    targetCountText.alignment = ['left', 'center'];
    targetCountText.justify = 'left';
    targetCountText.helpTip = uiText('targetCountHelp');

    var estimateSec = estimateProcessingSeconds(stats.planned);
    var estimateGroup = infoStack.add('group');
    estimateGroup.orientation = 'row';
    estimateGroup.alignment = 'fill';
    estimateGroup.alignChildren = ['left', 'center'];
    estimateGroup.preferredSize.width = optionPanelWidth - 32;
    estimateGroup.margins = 0;
    var estimateText = estimateGroup.add('statictext', undefined, uiText('estimateTime') + ': ' + formatEstimatedTime(estimateSec));
    estimateText.alignment = ['left', 'center'];
    estimateText.justify = 'left';
    estimateText.helpTip = uiText('estimateHelp');
    if (estimateSec >= 60) setStaticTextRed(estimateText);

    var warning = leftColumn.add('statictext', undefined, uiText('legacyWarning'));
    warning.alignment = ['center', 'center'];
    warning.justify = 'center';
    warning.helpTip = uiText('legacyHelp');

    // ボタン
    var btnGroup = leftColumn.add('group');
    btnGroup.alignment = 'right';
    var versionText = dialogVersionText();
    if (versionText) {
        var versionLabel = btnGroup.add('statictext', undefined, versionText);
        versionLabel.justify = 'left';
        setStaticTextMuted(versionLabel);
    }
    btnGroup.add('button', undefined, 'OK', {
        name: 'ok'
    });
    btnGroup.add('button', undefined, uiText('cancel'), {
        name: 'cancel'
    });

    var result = {
        ok: false,
        enableSaturationBoost: false,
        saturationBoostPct: SATURATION_BOOST_PCT,
        enableCMYKBalance: false,
        cmyKBalanceValue: CMY_K_BALANCE_VALUE,
        enableKBoost: false,
        enableLightColorProtect: false,
        avoidAutoBlackOverprint: DEFAULT_AVOID_AUTO_BLACK_OVERPRINT_ENABLED,
        selectSkippedObjects: true,
        ignoredSwatches: []
    };

    var compactSize = null;
    var leftSize = null;
    var swatchPanel = null;
    var swatchCatalog = null;
    var swatchList = null;
    var expandedGap = 12;
    function rememberCompactSize() {
        if (compactSize) return;
        compactSize = [dlg.size.width, dlg.size.height];
        leftSize = [leftColumn.size.width, leftColumn.size.height];
        leftColumn.preferredSize = leftSize;
        leftColumn.minimumSize = leftSize;
        leftColumn.maximumSize = leftSize;
    }
    function updateSwatchPanel() {
        rememberCompactSize();
        var expanded = chkIgnoreSwatches.value;
        var listWidth = Math.round((compactSize[0] - expandedGap - 20) * 1.5);
        var panelWidth = listWidth + 20;
        var position = [dlg.location.x, dlg.location.y];
        var firstList = expanded && !swatchPanel;
        if (firstList) {
            swatchCatalog = readIgnoredSwatchCatalog(doc || app.activeDocument);
            swatchPanel = dlg.add('panel', undefined, uiText('ignoredSwatchList'));
            swatchPanel.visible = false;
            swatchPanel.alignment = ['left', 'top'];
            swatchList = createIgnoredSwatchList(swatchPanel, swatchCatalog, panelWidth, leftSize[1]);
            if (swatchList) swatchList.onIgnoredCount = updateIgnoredCount;
        }
        if (swatchList) swatchList.setCheckInputEnabled(expanded);
        if (swatchPanel) {
            var panelSize = expanded ? [panelWidth, leftSize[1]] : [0, 0];
            swatchPanel.visible = expanded;
            swatchPanel.minimumSize = [0, 0];
            swatchPanel.maximumSize = panelSize;
            swatchPanel.preferredSize = panelSize;
            swatchPanel.minimumSize = panelSize;
        }
        var size = [expanded ? compactSize[0] + expandedGap + panelWidth : compactSize[0], compactSize[1]];
        dlg.spacing = expanded ? expandedGap : 0;
        dlg.minimumSize = [0, 0];
        dlg.maximumSize = size;
        dlg.minimumSize = size;
        dlg.preferredSize = size;
        dlg.layout.layout(true);
        dlg.size = size;
        dlg.layout.resize();
        // Illustrator 31 can leave subitem images blank on the first layout.
        if (firstList && swatchList) {
            swatchPanel.visible = false;
            swatchPanel.visible = true;
            dlg.update();
            dlg.layout.layout(true);
            dlg.layout.resize();
        }
        dlg.location = position;
    }
    dlg.onShow = rememberCompactSize;
    dlg.onDeactivate = function () { if (swatchList) swatchList.cancelPendingCheck(); };
    dlg.onClose = function () { if (swatchList) swatchList.setCheckInputEnabled(false); };
    chkIgnoreSwatches.onClick = updateSwatchPanel;

    updateEnabled();
    updateBalanceToleranceDisplay();
    dlg.layout.layout(true);

    var ret;
    try { ret = dlg.show(); }
    finally { if (swatchList) swatchList.setCheckInputEnabled(false); }
    if (ret !== 1) {
        return result; // ok=false のまま返す
    }

    result.ok = true;
    result.enableSaturationBoost = chkSatBoost.value;
    result.saturationBoostPct = readDropdownInt(ddSat, result.saturationBoostPct);
    result.cmyKBalanceValue = snapToStep(readSliderInt(sliderCMYKBalance, result.cmyKBalanceValue), balanceSliderStep, -100, 100);
    result.enableCMYKBalance = result.cmyKBalanceValue !== 0;
    result.enableKBoost = result.cmyKBalanceValue === K_BOOST_BALANCE_VALUE && chkKBoost.value;
    result.enableLightColorProtect = result.cmyKBalanceValue > 0 && chkProtectLightColors.value;
    result.avoidAutoBlackOverprint = chkAvoidAutoBlackOverprint.value;
    result.selectSkippedObjects = chkSelectSkippedObjects.value;
    if (chkIgnoreSwatches.value && swatchCatalog) {
        for (var si = 0; si < swatchCatalog.entries.length; si++) {
            var swatch = swatchCatalog.entries[si];
            if (swatch.ignored) result.ignoredSwatches.push({
                key: swatch.key, kind: swatch.kind, name: swatch.name, preview: swatch.preview,
                previewHex: swatch.previewHex, previewKind: swatch.previewKind
            });
        }
    }
    return result;
}

/////////////////////////////////////////
// ユーティリティ関数
/////////////////////////////////////////

// 現在時刻をミリ秒で返す（処理時間計測用）
function nowMs() {
    return (new Date()).getTime();
}

// 数値を小数第2位で丸め（表示用）
function round2(x) {
    return Math.round(x * 100) / 100;
}

// === 入力CMYK→出力CMYK キャッシュ（丸めはキャッシュ専用） ===
var resultCache = {};
var cacheHitCount = 0;
var resultCacheLookupCount = 0;

function cacheKeyUnit(v) {
    var n = Math.round(v * CACHE_KEY_SCALE);
    if (isNaN(n)) return 0;
    if (n < 0) return 0;
    if (n > CACHE_KEY_MAX) return CACHE_KEY_MAX;
    return n;
}

function cacheKeyFromCMYK(c, m, y, k) {
    var cKey = cacheKeyUnit(c);
    var mKey = cacheKeyUnit(m);
    var yKey = cacheKeyUnit(y);
    var kKey = cacheKeyUnit(k);
    return (((cKey * CACHE_KEY_BASE + mKey) * CACHE_KEY_BASE + yKey) *
        CACHE_KEY_BASE + kKey);
}

function cacheGetResult(cmyk, key) {
    if (key == null) key = cacheKeyFromCMYK(cmyk.c, cmyk.m, cmyk.y, cmyk.k);
    var cached = resultCache[key] || null;
    if (!cached || !isSameCMYK(cached.input, cmyk)) return null;
    return cached;
}

function cachePutResult(inCmyk, result, key) {
    if (key == null) key = cacheKeyFromCMYK(inCmyk.c, inCmyk.m, inCmyk.y, inCmyk.k);
    resultCache[key] = {
        input: copyCMYK(inCmyk),
        changed: !!result.changed,
        reason: result.reason || null,
        out: result.out ? copyCMYK(result.out) : null
    };
}

// === CMYK→Lab メモ化（キャッシュ専用丸め） ===
var labConvCache = {};
var kOnlyIntegerLabCache = new Array(101);
var labConvCacheCount = 0;

// === Spot（グローバルCMYK）の処理済み管理 ===
var processedSpotMap = {};
var processedGradientMap = {};
var spotReferenceKeys = [];
var gradientReferenceKeys = [];
var ignoredSwatchRules = null;
var swatchPreviewCRCTable = null;
var pendingSpotRenames = [];
var spotRenameSkippedCount = 0;
var createdColorResources = [];
var colorDocument = null;
var opacityStateCache = {};
var opacityReferenceKeys = [];
var autoBlackOverprintState = createAutoBlackOverprintState();
var CMYK_SWATCH_NAME_PATTERN = /^[ \t]*C[ \t]*=[ \t]*(\d+(?:\.\d+)?)[ \t]+M[ \t]*=[ \t]*(\d+(?:\.\d+)?)[ \t]+Y[ \t]*=[ \t]*(\d+(?:\.\d+)?)[ \t]+K[ \t]*=[ \t]*(\d+(?:\.\d+)?)(?:[ \t]+\(([\s\S]*)\))?[ \t]*$/;

function hostCollectionObjectKey(obj, prefix, references) {
    if (!obj) return null;
    try {
        var index = obj.index;
        if ((typeof index === 'number' || typeof index === 'string') && (index || index === 0)) {
            return prefix + ':idx:' + String(index);
        }
    } catch (e) { }
    try {
        var name = obj.name;
        if (name) return prefix + ':name:' + String(name);
    } catch (e2) { }
    for (var i = 0, n = references.length; i < n; i++) {
        if (references[i].ref === obj) return references[i].key;
    }
    var key = prefix + ':ref:' + references.length;
    references.push({
        ref: obj,
        key: key
    });
    return key;
}

function spotKey(spot) {
    return hostCollectionObjectKey(spot, 'spot', spotReferenceKeys);
}

function gradientKey(gradient) {
    return hostCollectionObjectKey(gradient, 'gradient', gradientReferenceKeys);
}

function readIgnoredSwatchCatalog(doc) {
    var result = { entries: [], failures: 0, failed: false };
    var swatches;
    var count;
    try {
        swatches = doc.swatches;
        count = swatches.length;
        if (typeof count !== 'number' || !isFinite(count) || count < 0) throw new Error('Invalid swatch collection');
    } catch (e) {
        result.failed = true;
        return result;
    }
    var seen = {};
    for (var i = 0; i < count; i++) {
        try {
            var swatch = swatches[i];
            var color = swatch.color;
            if (!color) continue;
            var type = String(color.typename);
            var reference;
            var key;
            var kind;
            if (type === 'SpotColor') {
                reference = color.spot;
                if (reference.colorType === ColorModel.PROCESS) kind = 'global';
                else if (reference.colorType === ColorModel.SPOT) kind = 'spot';
                else continue;
                key = spotKey(reference);
            } else if (type === 'GradientColor') {
                reference = color.gradient;
                kind = 'gradient';
                key = gradientKey(reference);
            } else {
                continue;
            }
            if (!key || seen[key]) continue;
            var name = kind === 'global' || kind === 'spot' ? reference.name : swatch.name;
            if (typeof name !== 'string') throw new Error('Swatch name unavailable');
            seen[key] = true;
            result.entries.push({ key: key, kind: kind, name: name, reference: reference, ignored: false });
        } catch (readError) {
            result.failures++;
        }
    }
    return result;
}

function createIgnoredSwatchRules(entries) {
    if (!entries || entries.length === 0) return null;
    var rules = { keys: {}, entries: [], matchedKeys: {}, unmatchedCount: 0,
        hasSpots: false, gradientMatches: {}, ignoredCount: 0 };
    for (var i = 0; i < entries.length; i++) {
        var entry = entries[i];
        if (!rules.keys[entry.key]) {
            rules.keys[entry.key] = true;
            rules.entries.push({ key: entry.key, name: entry.name, preview: entry.preview });
            rules.unmatchedCount++;
        }
        if (entry.kind === 'global' || entry.kind === 'spot') rules.hasSpots = true;
    }
    return rules;
}

function recordIgnoredSwatchMatch(key, rules) {
    if (!rules.keys[key]) return false;
    if (!rules.matchedKeys[key]) {
        rules.matchedKeys[key] = true;
        rules.unmatchedCount--;
    }
    return true;
}

function collectIgnoredSwatches(rules) {
    var swatches = [];
    if (!rules) return swatches;
    for (var i = 0; i < rules.entries.length; i++) {
        var entry = rules.entries[i];
        if (rules.matchedKeys[entry.key] && typeof entry.name === 'string') {
            swatches.push({ name: entry.name, preview: entry.preview });
        }
    }
    return swatches;
}

function ignoredGradientDecision(gradient, key, rules) {
    if (!rules.hasSpots) return null;
    if (typeof rules.gradientMatches[key] !== 'undefined') return rules.gradientMatches[key];
    var decision = null;
    try {
        var stops = gradient.gradientStops;
        var count = stops.length;
        if (typeof count !== 'number' || !isFinite(count) || count < 2) throw new Error('Gradient stops unavailable');
        for (var i = 0; i < count; i++) {
            checkpointProgress();
            try {
                var color = stops[i].color;
                if (color && color.typename === 'SpotColor' && recordIgnoredSwatchMatch(spotKey(color.spot), rules)) {
                    decision = 'ignore';
                    if (rules.unmatchedCount === 0) break;
                }
            } catch (stopError) {
                if (isUserCancelledError(stopError)) throw stopError;
                if (decision !== 'ignore') decision = 'gradientStopFailed';
            }
        }
    } catch (e) {
        if (isUserCancelledError(e)) throw e;
        if (decision !== 'ignore') decision = 'gradientStopFailed';
    }
    rules.gradientMatches[key] = decision;
    return decision;
}

function ignoredPaintDecision(source, rules) {
    if (source.reason) return source.reason;
    var color = source.color;
    if (!color) return null;
    try {
        if (source.typeName === 'SpotColor') {
            return recordIgnoredSwatchMatch(spotKey(color.spot), rules) ? 'ignore' : null;
        }
        if (source.typeName === 'GradientColor') {
            var gradient = color.gradient;
            var key = gradientKey(gradient);
            var matchedDefinition = recordIgnoredSwatchMatch(key, rules);
            if (matchedDefinition && rules.unmatchedCount === 0) return 'ignore';
            var stopDecision = ignoredGradientDecision(gradient, key, rules);
            return matchedDefinition ? 'ignore' : stopDecision;
        }
    } catch (e) {
        if (isUserCancelledError(e)) throw e;
        return 'colorReadFailed';
    }
    return null;
}

function ignoredObjectDecision(prepared, rules) {
    var failure = null;
    var matched = false;
    for (var i = 0; i < prepared.length; i++) {
        var task = prepared[i];
        if (task.reason && !failure) failure = task.reason;
        for (var p = 0; p < task.paints.length; p++) {
            var decision = ignoredPaintDecision(task.paints[p].source, rules);
            if (decision === 'ignore') {
                matched = true;
                if (rules.unmatchedCount === 0) return decision;
            } else if (decision && !failure) {
                failure = decision;
            }
        }
    }
    return matched ? 'ignore' : failure;
}

function markProcessedSpot(key, state) {
    if (key) processedSpotMap[key] = state;
}

function trackColorResource(value, dependencies) {
    var record = { value: value, uses: 0, keep: false, dependencies: dependencies || [] };
    createdColorResources.push(record);
    return record;
}

function retainColorResource(record) {
    if (!record) return;
    record.uses++;
    if (record.uses !== 1) return;
    for (var i = 0; i < record.dependencies.length; i++) {
        retainColorResource(record.dependencies[i]);
    }
}

function releaseColorResource(record) {
    if (!record || record.uses === 0) return;
    record.uses--;
    if (record.uses !== 0) return;
    for (var i = 0; i < record.dependencies.length; i++) {
        releaseColorResource(record.dependencies[i]);
    }
}

function preserveColorResource(record) {
    if (!record || record.keep) return;
    // 代入が例外になった場合、ホストが途中まで反映した可能性を考慮する。
    record.keep = true;
    for (var i = 0; i < record.dependencies.length; i++) {
        preserveColorResource(record.dependencies[i]);
    }
}

function removeUnusedColorResources() {
    for (var i = createdColorResources.length - 1; i >= 0; i--) {
        var record = createdColorResources[i];
        if (record.uses === 0 && !record.keep) {
            try { record.value.remove(); } catch (e) { }
        }
    }
    createdColorResources = [];
}

function buildGlobalCMYKSwatchName(originalName, cmyk) {
    var name = 'C=' + cmyk.c + ' M=' + cmyk.m + ' Y=' + cmyk.y + ' K=' + cmyk.k;
    var match = CMYK_SWATCH_NAME_PATTERN.exec(originalName);
    if (match) {
        for (var i = 1; i <= 4; i++) {
            if (Number(match[i]) > 100) {
                match = null;
                break;
            }
        }
    }
    // 既に付けたCMYK表記だけを更新し、独自名に含まれる括弧や空白も保持する。
    if (match) return typeof match[5] === 'string' ? name + ' (' + match[5] + ')' : name;
    return name + ' (' + originalName + ')';
}

function queueSpotRename(spot, originalName, cmyk, sourceName, resource) {
    if (arguments.length < 4) sourceName = originalName;
    if (typeof originalName !== 'string' || typeof sourceName !== 'string') {
        spotRenameSkippedCount++;
        return;
    }
    var newName = buildGlobalCMYKSwatchName(sourceName, cmyk);
    if (newName === originalName) return;
    pendingSpotRenames.push({ spot: spot, originalName: originalName, newName: newName, resource: resource });
}

function readSwatchNameCounts(doc) {
    var counts = {};
    var swatches = doc.swatches;
    for (var i = 0, n = swatches.length; i < n; i++) {
        var name = swatches[i].name;
        if (typeof name !== 'string') throw new Error('Cannot read swatch name');
        var key = 'swatch:' + name;
        counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
}

function restoreSpotName(task) {
    try {
        if (task.spot.name !== task.originalName) task.spot.name = task.originalName;
        return task.spot.name === task.originalName;
    } catch (e) {
        return false;
    }
}

function applyPendingSpotRenames(doc) {
    var tasks = [];
    for (var p = 0; p < pendingSpotRenames.length; p++) {
        var pending = pendingSpotRenames[p];
        if (!pending.resource || pending.resource.uses > 0 || pending.resource.keep) tasks.push(pending);
    }
    pendingSpotRenames = [];
    if (tasks.length === 0) return;

    // 衝突確認はスウォッチ一覧を一度だけ読む。取得できなければ改名しない。
    var nameCounts;
    try {
        nameCounts = readSwatchNameCounts(doc);
    } catch (e) {
        spotRenameSkippedCount += tasks.length;
        return;
    }

    for (var i = 0, n = tasks.length; i < n; i++) {
        var task = tasks[i];
        var newKey = 'swatch:' + task.newName;
        if (nameCounts[newKey] > 0) {
            spotRenameSkippedCount++;
            continue;
        }
        try {
            if (task.spot.name !== task.originalName) {
                spotRenameSkippedCount++;
                continue;
            }
        } catch (e2) {
            spotRenameSkippedCount++;
            continue;
        }
        try {
            task.spot.name = task.newName;
            // 切り詰め等で独自名が失われた場合も、元の名前へ戻す。
            if (task.spot.name !== task.newName) throw new Error('Swatch name was not retained');
        } catch (e3) {
            if (!restoreSpotName(task)) {
                // 名前一覧との整合性を確認できないため、残りの改名も見送る。
                spotRenameSkippedCount += n - i;
                return;
            }
            spotRenameSkippedCount++;
            continue;
        }
        var oldKey = 'swatch:' + task.originalName;
        nameCounts[oldKey] = Math.max(0, (nameCounts[oldKey] || 0) - 1);
        nameCounts[newKey] = 1;
    }
}

function isK100CMYK(cmyk) {
    return cmyk.c === 0 && cmyk.m === 0 && cmyk.y === 0 && cmyk.k === 100;
}

function isAutoBlackOverprintCMYK(cmyk) {
    var expected = AUTO_BLACK_OVERPRINT_CMYK;
    return Math.abs(cmyk.c - expected.c) <= AUTO_BLACK_OVERPRINT_CMYK_EPS &&
        Math.abs(cmyk.m - expected.m) <= AUTO_BLACK_OVERPRINT_CMYK_EPS &&
        (Math.abs(cmyk.y - expected.y) <= AUTO_BLACK_OVERPRINT_CMYK_EPS ||
            Math.abs(cmyk.y - AUTO_BLACK_OVERPRINT_MIN_Y) <= AUTO_BLACK_OVERPRINT_CMYK_EPS) &&
        Math.abs(cmyk.k - expected.k) <= AUTO_BLACK_OVERPRINT_CMYK_EPS;
}

function hasMinimumAutoBlackOverprintYellow(cmyk) {
    return isAutoBlackOverprintCMYK(cmyk) && cmyk.y >= AUTO_BLACK_OVERPRINT_MIN_Y;
}

function verifyAutoBlackOverprintSpot(spot) {
    var color = spot.color;
    if (spot.colorType !== ColorModel.PROCESS || !color || color.typename !== 'CMYKColor' ||
        !hasMinimumAutoBlackOverprintYellow(readCMYKValues(color))) {
        throw new Error('Overprint avoidance swatch must retain at least 1% yellow');
    }
}

function isAutoBlackOverprintSwatchName(name) {
    var names = UI_TEXT.autoBlackOverprintSwatchName;
    if (name === names.ja || name === names.en) return true;
    if (typeof name !== 'string') return false;
    var bases = [names.ja, names.en];
    for (var i = 0; i < bases.length; i++) {
        if (name.indexOf(bases[i]) === 0 && /^ \([1-9]\d*\)$/.test(name.substring(bases[i].length))) return true;
    }
    return false;
}

function isAutoBlackOverprintDefinition(name, cmyk) {
    return isAutoBlackOverprintSwatchName(name) && isAutoBlackOverprintCMYK(cmyk);
}

function readCMYKValues(color) {
    return { c: color.cyan, m: color.magenta, y: color.yellow, k: color.black };
}

function readSolidProcessCMYK(color) {
    if (!color) return null;
    var typeName = color.typename;
    if (typeName === 'SpotColor') {
        // 濃度が100%未満なら、定義がK100でも使用箇所の色はK100ではない。
        if (color.tint !== 100) return null;
        var spot = color.spot;
        if (!spot || spot.colorType !== ColorModel.PROCESS) return null;
        color = spot.color;
        if (!color) return null;
        typeName = color.typename;
    }
    if (typeName === 'CMYKColor') return readCMYKValues(color);
    // 墨ノセ回避の最終判定だけで、グレー濃度100%をK100として扱う。
    if (typeName === 'GrayColor' && color.gray === 100) return { c: 0, m: 0, y: 0, k: 100 };
    return null;
}

function readFullyOpaqueState(item) {
    // 1: 全階層100%、0: 半透明、-1: 取得できず判定不可。
    var trail = [];
    var seen = {};
    var state = -1;
    var depth = 0;
    try {
        while (item) {
            if (++depth % 100 === 0) checkpointProgress();
            if (item.typename === 'Document') { state = 1; break; }
            var key = artItemKey(item, opacityReferenceKeys);
            if (typeof opacityStateCache[key] !== 'undefined') { state = opacityStateCache[key]; break; }
            if (seen[key]) break;
            seen[key] = true;
            trail.push(key);
            var opacity = item.opacity;
            if (typeof opacity !== 'number' || !isFinite(opacity)) break;
            if (opacity !== 100) { state = 0; break; }
            item = item.parent;
        }
    } catch (e) { if (isUserCancelledError(e)) throw e; }
    for (var i = 0; i < trail.length; i++) opacityStateCache[trail[i]] = state;
    return state;
}

function createAutoBlackOverprintState() {
    return { tasks: [], spot: null, resource: null, spotChecked: false, spotFailureReason: null, colorApplied: false };
}

function queueAutoBlackOverprintTask(target, propName, entry, alreadyChanged, convertedResource, selectionTask) {
    var isText = entry.typeName === 'TextFrame';
    var overprintPropName = propName === 'fillColor' ?
        (isText ? 'overprintFill' : 'fillOverprint') :
        (isText ? 'overprintStroke' : 'strokeOverprint');
    var task = {
        target: target,
        propName: propName,
        overprintPropName: overprintPropName,
        alreadyChanged: alreadyChanged,
        convertedResource: convertedResource
    };
    if (isText && selectionTask && selectionTask.kind === 'textRun') {
        // 属性参照は保持せず、既存の開始・終了位置から後処理の直前に取得する。
        task.textRun = selectionTask;
        task.target = null;
    }
    if (entry.workList) {
        // 作業用記録は次の対象で再利用するため、後処理には一覧と添字を渡す。
        task.workList = entry.workList;
        task.workIndex = entry.workIndex;
    } else {
        task.entry = entry;
    }
    autoBlackOverprintState.tasks.push(task);
}

function getAutoBlackOverprintSpot(doc) {
    if (autoBlackOverprintState.spotChecked) return autoBlackOverprintState.spot;
    autoBlackOverprintState.spotChecked = true;
    var createdSpot = null;
    var failureReason = 'autoBlackOverprintReadFailed';
    try {
        var definition = AUTO_BLACK_OVERPRINT_CMYK;
        var name = uiText('autoBlackOverprintSwatchName');
        var swatches = doc.swatches;
        var nameConflict = false;
        var legacyNameConflict = false;
        var names = {};
        for (var i = 0, n = swatches.length; i < n; i++) {
            var swatch = swatches[i];
            var swatchName = swatch.name;
            names['swatch:' + swatchName] = true;
            if (swatchName === name) nameConflict = true;
            if (!isAutoBlackOverprintSwatchName(swatchName)) continue;
            var color = swatch.color;
            if (!color || color.typename !== 'SpotColor') continue;
            var cmyk = readSolidProcessCMYK(color);
            if (cmyk && isAutoBlackOverprintDefinition(swatchName, cmyk)) {
                if (!hasMinimumAutoBlackOverprintYellow(cmyk)) {
                    if (swatchName === name) legacyNameConflict = true;
                    continue;
                }
                autoBlackOverprintState.spot = color.spot;
                return autoBlackOverprintState.spot;
            }
        }
        // 同名の別の色を上書きしない。失敗は未適用として報告する。
        if (nameConflict && !legacyNameConflict) {
            autoBlackOverprintState.spotFailureReason = 'autoBlackOverprintNameConflict';
            return null;
        }
        // 旧版のY1は新しい定義へ置き換え、選択した使用箇所に適用する。
        if (legacyNameConflict) {
            var suffix = 2;
            var baseName = name;
            do { name = baseName + ' (' + suffix++ + ')'; } while (names['swatch:' + name]);
        }
        failureReason = 'autoBlackOverprintCreateFailed';
        createdSpot = doc.spots.add();
        createdSpot.colorType = ColorModel.PROCESS;
        createdSpot.color = makeCMYK(definition.c, definition.m, definition.y, definition.k);
        createdSpot.name = name;
        if (createdSpot.name !== name) throw new Error('Unexpected swatch name');
        failureReason = 'autoBlackOverprintVerifyFailed';
        verifyAutoBlackOverprintSpot(createdSpot);
        autoBlackOverprintState.spot = createdSpot;
        autoBlackOverprintState.resource = trackColorResource(createdSpot);
        return autoBlackOverprintState.spot;
    } catch (e) {
        autoBlackOverprintState.spotFailureReason = failureReason;
        if (createdSpot) {
            try { createdSpot.remove(); } catch (removeError) { }
        }
        return null;
    }
}

function clearPaintOverprint(task) {
    var propName = task.overprintPropName;
    if (task.target[propName] === false) return false;
    task.target[propName] = false;
    if (task.target[propName] !== false) throw new Error('Overprint could not be disabled');
    return true;
}

function autoBlackTaskEntry(task, scratch) {
    if (!task.workList) return task.entry;
    return loadSelectionWorkEntry(task.workList, task.workIndex, scratch);
}

function applyAutoBlackOverprintTask(task, doc, entry) {
    entry = entry || autoBlackTaskEntry(task);
    if (task.textRun) {
        task.target = readTextTaskAttributes(entry, task.textRun);
        if (!task.target) return makeColorProcessResult(false, 'textAttributesReadFailed');
    }
    var cmyk;
    var dedicatedColor;
    var alreadyProtected;
    try {
        var sourceColor = task.target[task.propName];
        cmyk = readSolidProcessCMYK(sourceColor);
        // 値で先に絞り、専用色でない場合の追加の名前取得を避ける。
        dedicatedColor = cmyk && isAutoBlackOverprintCMYK(cmyk) &&
            sourceColor.typename === 'SpotColor' && isAutoBlackOverprintDefinition(sourceColor.spot.name, cmyk);
        alreadyProtected = dedicatedColor && hasMinimumAutoBlackOverprintYellow(cmyk);
    } catch (e) {
        return makeColorProcessResult(false, 'colorReadFailed');
    }
    if (!cmyk || (!isK100CMYK(cmyk) && !dedicatedColor)) return makeColorProcessResult(false);
    if (typeof entry.autoBlackOverprintOpacityState === 'undefined') {
        entry.autoBlackOverprintOpacityState = readFullyOpaqueState(entry.target);
        if (entry.workList) entry.workList.opacityStates[entry.workIndex] = entry.autoBlackOverprintOpacityState;
    }
    if (entry.autoBlackOverprintOpacityState !== 1) {
        return makeColorProcessResult(false, entry.autoBlackOverprintOpacityState < 0 ? 'opacityReadFailed' : null);
    }
    var paintChanged = false;
    if (!alreadyProtected) {
        var spot = getAutoBlackOverprintSpot(doc);
        if (!spot) return makeColorProcessResult(false, autoBlackOverprintState.spotFailureReason || 'autoBlackOverprintFailed');
        try {
            var color = new SpotColor();
            color.spot = spot;
            color.tint = 100;
            task.target[task.propName] = color;
            retainColorResource(autoBlackOverprintState.resource);
            releaseColorResource(task.convertedResource);
            paintChanged = true;
            autoBlackOverprintState.colorApplied = true;
        } catch (e2) {
            preserveColorResource(autoBlackOverprintState.resource);
            return makeColorProcessResult(false, 'autoBlackOverprintFailed');
        }
    }
    // 色の代入後に、対象の塗りまたは線の属性だけを解除する。
    try {
        if (clearPaintOverprint(task)) paintChanged = true;
    } catch (e3) {
        return makeColorProcessResult(paintChanged, 'overprintWriteFailed');
    }
    return makeColorProcessResult(paintChanged);
}

function applyAutoBlackOverprint(doc) {
    // オフでは対象色・不透明度・スウォッチの判定を一切行わない。
    if (!AVOID_AUTO_BLACK_OVERPRINT_ENABLED) return 0;
    var tasks = autoBlackOverprintState.tasks;
    var addedChanges = 0;
    var scratch = createSelectionArtItemRecord(null, '', null);
    for (var i = 0, n = tasks.length; i < n; i++) {
        checkpointProgress(); // 更新間隔の制御はcheckpoint内で行う。
        var task = tasks[i];
        var entry = autoBlackTaskEntry(task, scratch);
        var result = applyAutoBlackOverprintTask(task, doc, entry);
        if (result.reason) countSkip(entry, result.reason);
        if (result.changed && !task.alreadyChanged) addedChanges++;
    }
    autoBlackOverprintState.tasks = [];
    return addedChanges;
}

function trimLabCacheAfterSearch() {
    if (LAB_CACHE_MAX_ENTRIES <= 0) return;
    if (labConvCacheCount <= LAB_CACHE_MAX_ENTRIES) return;
    labConvCache = {};
    labConvCacheCount = 0;
}

function isKOnlyCMYKValues(c, m, y) {
    return c === 0 && m === 0 && y === 0;
}

function integerKCacheIndex(k) {
    var rounded = Math.round(k);
    if (rounded < 0 || rounded > 100) return -1;
    return Math.abs(k - rounded) < 1e-9 ? rounded : -1;
}

function cmykToLab(c, m, y, k, knownKey) {
    var isKOnly = isKOnlyCMYKValues(c, m, y);
    var integerK = isKOnly ? integerKCacheIndex(k) : -1;
    var key;
    var cached;

    if (integerK >= 0) {
        cached = kOnlyIntegerLabCache[integerK];
    } else {
        key = knownKey == null ? cacheKeyFromCMYK(c, m, y, k) : knownKey;
        cached = labConvCache[key];
        if (cached &&
            (cached.c !== c || cached.m !== m || cached.y !== y || cached.k !== k)) {
            cached = null;
        }
    }
    if (cached) return integerK >= 0 ? cached : cached.lab;

    var lab = app.convertSampleColor(
        ImageColorSpace.CMYK,
        [c, m, y, integerK >= 0 ? integerK : k],
        ImageColorSpace.LAB,
        ColorConvertPurpose.defaultpurpose
    );
    var out = {
        L: lab[0],
        a: lab[1],
        b: lab[2]
    };

    if (integerK >= 0) {
        kOnlyIntegerLabCache[integerK] = out;
    } else {
        if (!labConvCache[key]) labConvCacheCount++;
        labConvCache[key] = {
            c: c,
            m: m,
            y: y,
            k: k,
            lab: out
        };
    }
    return out;
}

function getKOnlyIntegerLab(k) {
    var lab = kOnlyIntegerLabCache[k];
    return lab || cmykToLab(0, 0, 0, k);
}

// ΔE76: Lab間のユークリッド距離を計算（色差評価）
function de76(L1, a1, b1, L2, a2, b2) {
    var dL = L1 - L2,
        da = a1 - a2,
        db = b1 - b2;
    return Math.sqrt(dL * dL + da * da + db * db);
}

function labChroma(lab) {
    return Math.sqrt(lab.a * lab.a + lab.b * lab.b);
}

function labABDelta(a, b) {
    var da = a.a - b.a;
    var db = a.b - b.b;
    return Math.sqrt(da * da + db * db);
}

function smoothUnit(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
}

function clampPct(v) {
    if (v < 0) return 0;
    if (v > 100) return 100;
    return v;
}

function copyCMYK(cmyk) {
    return {
        c: cmyk.c,
        m: cmyk.m,
        y: cmyk.y,
        k: cmyk.k
    };
}

function makeLabResultFromKnownLab(cmyk, targetLab, lab) {
    var out = copyCMYK(cmyk);
    out.L = lab.L;
    out.a = lab.a;
    out.b = lab.b;
    out.dE = de76(targetLab.L, targetLab.a, targetLab.b, lab.L, lab.a, lab.b);
    return out;
}

function makeLabResultFromCMYK(cmyk, targetLab) {
    return makeLabResultFromKnownLab(
        cmyk,
        targetLab,
        cmykToLab(cmyk.c, cmyk.m, cmyk.y, cmyk.k)
    );
}

// CMYKColor オブジェクトを生成
function makeCMYK(c, m, y, k) {
    var cc = new CMYKColor();
    cc.cyan = c;
    cc.magenta = m;
    cc.yellow = y;
    cc.black = k;
    return cc;
}

// CMYK値を整数に丸め
function roundCMYKValue(v, applyZeroThreshold) {
    var r = Math.round(v);
    // 薄い色の保護が有効なら、探索中の評価から最終出力まで1〜3%も残す。
    if (applyZeroThreshold && !LIGHT_COLOR_PROTECT_ENABLED && r <= ZERO_THR) return 0;
    return clampPct(r);
}

function roundCMYK(cmyk, applyZeroThreshold) {
    return {
        c: roundCMYKValue(cmyk.c, applyZeroThreshold),
        m: roundCMYKValue(cmyk.m, applyZeroThreshold),
        y: roundCMYKValue(cmyk.y, applyZeroThreshold),
        k: roundCMYKValue(cmyk.k, applyZeroThreshold)
    };
}

// CMYK値の確定処理（整数化→閾値適用）
function finalizeCMYK(cmyk) {
    return roundCMYK(cmyk, true);
}


// ==== 小行列ソルバ＆LS微調整（K-onlyで一気にLを合わせる） ====
function _solveSymmetric(JTJ, b) {
    var n = JTJ.length;
    var M = new Array(n);
    for (var i = 0; i < n; i++) {
        M[i] = JTJ[i].slice();
        M[i].push(b[i]);
    }
    for (var k = 0; k < n; k++) {
        var piv = Math.abs(M[k][k]),
            pr = k;
        for (var r = k + 1; r < n; r++) {
            var v = Math.abs(M[r][k]);
            if (v > piv) {
                piv = v;
                pr = r;
            }
        }
        if (piv < LS_PIVOT_EPS) return null;
        if (pr != k) {
            var t = M[k];
            M[k] = M[pr];
            M[pr] = t;
        }
        var div = M[k][k];
        for (var j = k; j <= n; j++) M[k][j] /= div;
        for (var i2 = 0; i2 < n; i2++) {
            if (i2 === k) continue;
            var f = M[i2][k];
            for (var j2 = k; j2 <= n; j2++) M[i2][j2] -= f * M[k][j2];
        }
    }
    var x = new Array(n);
    for (var i3 = 0; i3 < n; i3++) x[i3] = M[i3][n];
    return x;
}
function refineWithMaskLS(start, targetLab, allowed, currentLab) {
    var cur = copyCMYK(start);
    var baseCacheKey = cacheKeyFromCMYK(cur.c, cur.m, cur.y, cur.k);
    var lab = currentLab || cmykToLab(cur.c, cur.m, cur.y, cur.k, baseCacheKey);
    // 有効チャネルを列順に並べる
    var cols = [];
    for (var i = 0; i < CMYK_CHANNELS.length; i++) {
        var ch = CMYK_CHANNELS[i];
        if (allowed[ch]) cols.push(ch);
    }
    var p = cols.length;
    if (p === 0) return makeLabResultFromCMYK(cur, targetLab);
    // ヤコビアン J: 3 x p（上限では後退差分）
    var J = new Array(3);
    for (var r = 0; r < 3; r++) {
        J[r] = new Array(p);
        for (var c = 0; c < p; c++) J[r][c] = 0;
    }
    for (var ci = 0; ci < p; ci++) {
        ch = cols[ci];
        var h = LS_JACOBIAN_STEP;
        var trial = copyCMYK(cur);
        trial[ch] = clampPct(trial[ch] + h);
        var actualDelta = trial[ch] - cur[ch];
        var trialCacheKey = cacheKeyFromCMYK(trial.c, trial.m, trial.y, trial.k);
        if (actualDelta === 0 || trialCacheKey === baseCacheKey) {
            trial[ch] = clampPct(cur[ch] - h);
            actualDelta = trial[ch] - cur[ch];
            trialCacheKey = cacheKeyFromCMYK(trial.c, trial.m, trial.y, trial.k);
        }
        if (actualDelta === 0) continue;
        var lab2 = cmykToLab(trial.c, trial.m, trial.y, trial.k, trialCacheKey);
        J[0][ci] = (lab2.L - lab.L) / actualDelta;
        J[1][ci] = (lab2.a - lab.a) / actualDelta;
        J[2][ci] = (lab2.b - lab.b) / actualDelta;
    }
    // 正規方程式 A = J^T J + λI, b = J^T (target-lab)
    var A = new Array(p),
        bvec = new Array(p);
    for (var i2 = 0; i2 < p; i2++) {
        A[i2] = new Array(p);
        for (var j2 = 0; j2 < p; j2++) {
            var s = 0;
            for (var r2 = 0; r2 < 3; r2++) s += J[r2][i2] * J[r2][j2];
            A[i2][j2] = s;
        }
        A[i2][i2] += LS_LAMBDA;
    }
    var tL = targetLab.L - lab.L,
        ta = targetLab.a - lab.a,
        tb = targetLab.b - lab.b;
    for (var i4 = 0; i4 < p; i4++) {
        bvec[i4] = J[0][i4] * tL + J[1][i4] * ta + J[2][i4] * tb;
    }
    var dx = _solveSymmetric(A, bvec);
    if (dx) {
        for (var ci2 = 0; ci2 < p; ci2++) {
            var ch2 = cols[ci2];
            cur[ch2] = clampPct(cur[ch2] + dx[ci2]);
        }
    }
    return makeLabResultFromCMYK(cur, targetLab);
}

function isAlmostPureK(cmyk) {
    return cmyk.c <= ZERO_THR && cmyk.m <= ZERO_THR && cmyk.y <= ZERO_THR;
}

function applyCMYMask(cmyk, mask) {
    var out = copyCMYK(cmyk);
    if (!mask.c) out.c = 0;
    if (!mask.m) out.m = 0;
    if (!mask.y) out.y = 0;
    return out;
}

function refineBestCMYPair(start, targetLab) {
    var best = null;
    for (var i = 0; i < CMY_REFINE_MASKS.length; i++) {
        var mask = CMY_REFINE_MASKS[i];
        var maskedStart = applyCMYMask(start, mask);
        var candidate = refineWithMaskLSPasses(maskedStart, targetLab, mask, CMY_K_BALANCE_REFINE_PASSES);
        if (!best || candidate.dE < best.dE) {
            best = candidate;
        }
    }
    return best || makeLabResultFromCMYK(start, targetLab);
}

function finalizedLabResult(cmyk, targetLab) {
    return makeLabResultFromCMYK(finalizeCMYK(cmyk), targetLab);
}

function kIsReduced(base, candidate) {
    if (!base || !candidate) return false;
    return roundCMYKValue(candidate.k, true) < roundCMYKValue(base.k, true);
}

function findCMYBalanceResult(adj, targetLab, amount) {
    if (adj.k <= ZERO_THR) return adj;

    for (var i = 0; i < CMY_K_BALANCE_K_REDUCTION_FACTORS.length; i++) {
        var trialAmount = amount * CMY_K_BALANCE_K_REDUCTION_FACTORS[i];
        if (trialAmount <= 0) continue;

        var out = copyCMYK(adj);
        out.k = clampPct(adj.k * (1 - trialAmount));
        if (!kIsReduced(adj, out)) continue;

        var candidate = finalizedLabResult(refineBestCMYPair(out, targetLab), targetLab);
        if (!kIsReduced(adj, candidate)) continue;

        if (acceptCMYKBalanceResult(adj, candidate, amount, targetLab)) return candidate;
    }

    return adj;
}

function cmyKBalanceCurve(value) {
    var t = Math.abs(Number(value)) / 100;
    if (isNaN(t) || t <= 0) return 0;
    if (t >= 1) return 1;
    var denom = Math.exp(CMY_K_BALANCE_CURVE) - 1;
    if (denom <= 0) return t;
    return (Math.exp(CMY_K_BALANCE_CURVE * t) - 1) / denom;
}

function refineWithMaskLSPasses(start, targetLab, allowed, passes) {
    var best = makeLabResultFromCMYK(start, targetLab);
    for (var i = 0; i < passes; i++) {
        var next = refineWithMaskLS(best, targetLab, allowed, best);
        if (!next || next.dE > best.dE + CMY_K_BALANCE_CHANGE_EPS) break;
        if (Math.abs(next.dE - best.dE) < CMY_K_BALANCE_CHANGE_EPS) {
            best = next;
            break;
        }
        best = next;
    }
    return best;
}

function cmyKBalanceToleranceMultiplier(targetLab) {
    if (!targetLab) return 1;
    var L = Number(targetLab.L);
    if (isNaN(L)) return 1;
    if (L <= 0) return 2;
    if (L >= 100) return 1;
    return 1 + smoothUnit((100 - L) / 100);
}

function acceptCMYKBalanceResult(base, candidate, amount, targetLab) {
    if (!candidate) return false;
    if (candidate.dE <= base.dE) return true;
    var limit = (CMY_K_BALANCE_DE_BASE + (CMY_K_BALANCE_DE_RANGE * amount)) * cmyKBalanceToleranceMultiplier(targetLab);
    return candidate.dE <= limit;
}

function cmyTotal(cmyk) {
    if (!cmyk) return 0;
    return clampPct(cmyk.c) + clampPct(cmyk.m) + clampPct(cmyk.y);
}

function shouldProtectLightColorFromKBalance(base, candidate, targetLab) {
    if (!LIGHT_COLOR_PROTECT_ENABLED || !base || !candidate || !targetLab) return false;
    if (targetLab.L < LIGHT_COLOR_PROTECT_L_MIN) return false;
    if (labChroma(targetLab) < LIGHT_COLOR_PROTECT_CHROMA_MIN) return false;

    var removedCMY = cmyTotal(base) - cmyTotal(candidate);
    if (removedCMY < LIGHT_COLOR_PROTECT_CMY_REMOVED_MIN) return false;

    var addedK = Math.max(0, candidate.k - base.k);
    var replacementRatio = addedK / Math.max(removedCMY, 1);
    return replacementRatio < LIGHT_COLOR_PROTECT_K_REPLACEMENT_RATIO_MAX;
}

function applySaturationBoostToLab(lab, pct) {
    if (!lab || pct <= 0) return lab;
    var chroma = labChroma(lab);
    var boostWeight = smoothUnit(chroma / SATURATION_BOOST_FULL_CHROMA);
    var scale = 1 + ((pct * boostWeight) / 100);
    return {
        L: lab.L,
        a: lab.a * scale,
        b: lab.b * scale
    };
}

// -------- CMY/Kバランス補正（Labを維持するための後処理） --------
function applyCMYKBalance(adj, targetLab) {
    if (!adj || !targetLab) return adj;
    if (!CMY_K_BALANCE_ENABLED || CMY_K_BALANCE_VALUE === 0) return adj;
    if (isAlmostPureK(adj)) return adj;

    var balanceValue = CMY_K_BALANCE_VALUE;
    if (balanceValue < -100) balanceValue = -100;
    if (balanceValue > 100) balanceValue = 100;

    var amount = cmyKBalanceCurve(balanceValue);
    if (amount <= 0) return adj;

    var out = copyCMYK(adj);
    if (balanceValue > 0) {
        var cmyScale = 1 - amount;
        out.c = clampPct(out.c * cmyScale);
        out.m = clampPct(out.m * cmyScale);
        out.y = clampPct(out.y * cmyScale);
        var kRes = refineWithMaskLSPasses(out, targetLab, K_REFINE_MASK, CMY_K_BALANCE_REFINE_PASSES);
        // 実際に書き込む整数・閾値適用後の色で、薄色保護と許容色差を判定する。
        kRes = finalizedLabResult(kRes, targetLab);
        if (shouldProtectLightColorFromKBalance(adj, kRes, targetLab)) return adj;
        return acceptCMYKBalanceResult(adj, kRes, amount, targetLab) ? kRes : adj;
    } else {
        return findCMYBalanceResult(adj, targetLab, amount);
    }
}

// -------- 直接探索: CMYのうち1色以上を0にしたパターンでLabへ近づける --------
function makeKOnlyResult(k, targetLab, scoreContext) {
    k = Math.round(clampPct(k));
    var cache = scoreContext ? scoreContext.kOnlyResultCache : null;
    if (cache && cache.hasOwnProperty(k)) return cache[k];
    var cmyk = {
        c: 0,
        m: 0,
        y: 0,
        k: k
    };
    var result = makeLabResultFromKnownLab(cmyk, targetLab, getKOnlyIntegerLab(k));
    if (cache) cache[k] = result;
    return result;
}

function refineKOnly(targetLab, scoreContext) {
    var best = makeKOnlyResult(K_ONLY_SEED.k, targetLab, scoreContext);

    for (var si = 0; si < K_ONLY_REFINE_STEPS.length; si++) {
        var step = K_ONLY_REFINE_STEPS[si];
        for (var pass = 0; pass < 12; pass++) {
            var improved = false;
            var previousK = best.k;
            var plusAdopted = false;
            var plusK = Math.round(clampPct(best.k + step));
            if (plusK !== best.k) {
                var plusResult = makeKOnlyResult(plusK, targetLab, scoreContext);
                if (plusResult.dE < best.dE) {
                    best = plusResult;
                    improved = true;
                    plusAdopted = true;
                }
            }

            var minusK = Math.round(clampPct(best.k - step));
            if (plusAdopted && minusK === previousK) continue;
            if (minusK !== best.k) {
                var minusResult = makeKOnlyResult(minusK, targetLab, scoreContext);
                if (minusResult.dE < best.dE) {
                    best = minusResult;
                    improved = true;
                }
            }

            if (!improved) break;
        }
    }

    return makeKOnlyResult(finalizeCMYK(best).k, targetLab, scoreContext);
}

function findKOnlyByLightness(targetLab) {
    var bestK = 0;
    var bestLab = getKOnlyIntegerLab(bestK);
    var bestScore = Math.abs(targetLab.L - bestLab.L);

    for (var k = 1; k <= 100; k++) {
        var lab = getKOnlyIntegerLab(k);
        var score = Math.abs(targetLab.L - lab.L);
        if (score < bestScore || (score === bestScore && k > bestK)) {
            bestK = k;
            bestLab = lab;
            bestScore = score;
        }
    }

    return makeLabResultFromKnownLab({
        c: 0,
        m: 0,
        y: 0,
        k: bestK
    }, targetLab, bestLab);
}

function buildKBoostResult(targetLab) {
    if (!K_BOOST_ENABLED || CMY_K_BALANCE_VALUE !== K_BOOST_BALANCE_VALUE) return null;
    var kOnly = findKOnlyByLightness(targetLab);
    if (labABDelta(targetLab, kOnly) > kBoostABDeltaLimit(targetLab)) return null;
    return kOnly;
}

function kBoostABDeltaLimit(targetLab) {
    if (!targetLab) return K_BOOST_AB_DELTA_AT_L100;
    var L = Number(targetLab.L);
    if (isNaN(L)) return K_BOOST_AB_DELTA_AT_L100;
    if (L <= 0) return Number.POSITIVE_INFINITY;
    if (L > 100) L = 100;
    return K_BOOST_AB_DELTA_AT_L100 * (100 / L);
}

function getDirectPatternInfo(pattern) {
    var info = DIRECT_PATTERN_INFO[pattern];
    if (info) return info;
    throw uiText('undefinedCMYKPattern') + pattern;
}

function makeDirectPatternSeed(inputCMYK, info, removedMin) {
    if (removedMin == null) removedMin = minRemovedCMY(inputCMYK, info);
    var seedK = inputCMYK.k;
    if (removedMin > 0) {
        seedK = clampPct(seedK + removedMin * 0.5);
    }

    return {
        c: info.useC ? inputCMYK.c : 0,
        m: info.useM ? inputCMYK.m : 0,
        y: info.useY ? inputCMYK.y : 0,
        k: seedK
    };
}

function buildDirectPatternSeeds(inputCMYK, targetLab, info) {
    var seeds = [];
    var seen = {};
    var removedMin = minRemovedCMY(inputCMYK, info);
    addUniqueDirectSeed(seeds, seen, makeDirectPatternSeed(inputCMYK, info, removedMin));

    if (!needsExtraDirectSeeds(targetLab)) return seeds;

    var baseK = clampPct(inputCMYK.k);
    var approxKFromL = clampPct(100 - targetLab.L);

    addUniqueDirectSeed(seeds, seen, makeDirectPatternSeedWithK(inputCMYK, info, baseK));
    addUniqueDirectSeed(seeds, seen, makeDirectPatternSeedWithK(inputCMYK, info, clampPct(baseK - removedMin * 0.5)));
    addUniqueDirectSeed(seeds, seen, makeDirectPatternSeedWithK(inputCMYK, info, approxKFromL));
    addUniqueDirectSeed(seeds, seen, makeScaledDirectPatternSeed(inputCMYK, info, 0.75, approxKFromL));

    return seeds;
}

function needsExtraDirectSeeds(targetLab) {
    return targetLab.L < 25;
}

function addUniqueDirectSeed(seeds, seen, seed) {
    var key = Math.round(seed.c) + "|" + Math.round(seed.m) + "|" + Math.round(seed.y) + "|" + Math.round(seed.k);
    if (seen[key]) return;
    seen[key] = true;
    seeds.push(seed);
}

function makeDirectPatternSeedWithK(inputCMYK, info, kValue) {
    return {
        c: info.useC ? inputCMYK.c : 0,
        m: info.useM ? inputCMYK.m : 0,
        y: info.useY ? inputCMYK.y : 0,
        k: clampPct(kValue)
    };
}

function makeScaledDirectPatternSeed(inputCMYK, info, cmyScale, kValue) {
    return {
        c: info.useC ? clampPct(inputCMYK.c * cmyScale) : 0,
        m: info.useM ? clampPct(inputCMYK.m * cmyScale) : 0,
        y: info.useY ? clampPct(inputCMYK.y * cmyScale) : 0,
        k: clampPct(kValue)
    };
}

function minRemovedCMY(inputCMYK, info) {
    var minimum = 101;
    if (!info.useC && inputCMYK.c < minimum) minimum = inputCMYK.c;
    if (!info.useM && inputCMYK.m < minimum) minimum = inputCMYK.m;
    if (!info.useY && inputCMYK.y < minimum) minimum = inputCMYK.y;
    return minimum === 101 ? 0 : minimum;
}

function makeDirectCandidateFromCMYK(cmyk, info) {
    return makeDirectCandidateFromValues(cmyk.c, cmyk.m, cmyk.y, cmyk.k, info, null);
}

function makeDirectCandidateFromValues(c, m, y, k, info, score) {
    return {
        c: c,
        m: m,
        y: y,
        k: k,
        pattern: info.pattern,
        patternInfo: info,
        score: score
    };
}

function makeDirectScoreContext(targetLab) {
    var neutral = directNeutralWeight(targetLab);
    var darkWeight = exponentialDarkWeight(targetLab.L, DIRECT_K_DARK_CURVE);
    return {
        neutral: neutral,
        darkWeight: darkWeight,
        kWeight: neutral * darkWeight,
        scoreCache: {},
        kOnlyResultCache: {}
    };
}

function scoreDirectCMYKValues(c, m, y, k, targetLab, scoreContext) {
    var ctx = scoreContext || makeDirectScoreContext(targetLab);
    c = roundCMYKValue(c, true);
    m = roundCMYKValue(m, true);
    y = roundCMYKValue(y, true);
    k = roundCMYKValue(k, true);
    var key = cacheKeyFromCMYK(c, m, y, k);
    if (ctx.scoreCache.hasOwnProperty(key)) return ctx.scoreCache[key];
    var lab = cmykToLab(c, m, y, k, key);
    var dL = targetLab.L - lab.L;
    var da = targetLab.a - lab.a;
    var db = targetLab.b - lab.b;
    var ab2 = da * da + db * db;
    var dE = Math.sqrt(dL * dL + ab2);
    var grayCast = Math.sqrt(ab2);
    var nonK = c + m + y;
    var underL = dL > 0 ? dL : 0;

    var score = dE +
        (DIRECT_GRAY_CAST_WEIGHT * ctx.neutral * grayCast) +
        (DIRECT_NONK_WEIGHT * ctx.kWeight * nonK / 100) +
        (DIRECT_UNDER_LIGHTNESS_WEIGHT * ctx.darkWeight * underL);
    ctx.scoreCache[key] = score;
    return score;
}

function directNeutralWeight(lab) {
    return Math.exp(-labChroma(lab) / DIRECT_GRAY_CHROMA_SCALE);
}

function directKPreferenceWeight(lab) {
    return directNeutralWeight(lab) * exponentialDarkWeight(lab.L, DIRECT_K_DARK_CURVE);
}

function exponentialDarkWeight(L, curve) {
    var t = clamp01((100 - L) / 100);
    var denom = Math.exp(curve) - 1;
    if (denom <= 0) return t;
    return (Math.exp(curve * t) - 1) / denom;
}

function clamp01(v) {
    if (v < 0) return 0;
    if (v > 1) return 1;
    return v;
}

function refineDirectCandidate(candidate, targetLab, passesPerStep, scoreContext) {
    if (passesPerStep == null) passesPerStep = DIRECT_REFINE_PASSES_PER_STEP;
    var info = candidate.patternInfo || getDirectPatternInfo(candidate.pattern);
    var ids = info.channelIds;
    var bestC = candidate.c;
    var bestM = candidate.m;
    var bestY = candidate.y;
    var bestK = candidate.k;
    var bestScore = candidate.score;
    if (bestScore == null) {
        bestScore = scoreDirectCMYKValues(bestC, bestM, bestY, bestK, targetLab, scoreContext);
    }
    var dirC = 1;
    var dirM = 1;
    var dirY = 1;
    var dirK = 1;

    // 前回良かった方向を先に試し、採用直後の戻り確認を省く
    // 初期scoreが良いseedは近い場所から始まっているため、大きいstepを省く
    var refineSteps = (bestScore <= DIRECT_CLOSE_INITIAL_SCORE_MAX) ? DIRECT_CLOSE_REFINE_STEPS : DIRECT_REFINE_STEPS;
    for (var si = 0; si < refineSteps.length; si++) {
        var step = refineSteps[si];
        for (var pass = 0; pass < passesPerStep; pass++) {
            var improved = false;
            for (var ci = 0; ci < ids.length; ci++) {
                var id = ids[ci];
                var next;
                var nextScore;

                if (id === 0) {
                    next = clampPct(bestC + step * dirC);
                    if (next !== bestC) {
                        nextScore = scoreDirectCMYKValues(next, bestM, bestY, bestK, targetLab, scoreContext);
                        if (nextScore < bestScore) {
                            bestC = next;
                            bestScore = nextScore;
                            improved = true;
                            continue;
                        }
                    }
                    next = clampPct(bestC - step * dirC);
                    if (next !== bestC) {
                        nextScore = scoreDirectCMYKValues(next, bestM, bestY, bestK, targetLab, scoreContext);
                        if (nextScore < bestScore) {
                            bestC = next;
                            bestScore = nextScore;
                            dirC = -dirC;
                            improved = true;
                        }
                    }
                } else if (id === 1) {
                    next = clampPct(bestM + step * dirM);
                    if (next !== bestM) {
                        nextScore = scoreDirectCMYKValues(bestC, next, bestY, bestK, targetLab, scoreContext);
                        if (nextScore < bestScore) {
                            bestM = next;
                            bestScore = nextScore;
                            improved = true;
                            continue;
                        }
                    }
                    next = clampPct(bestM - step * dirM);
                    if (next !== bestM) {
                        nextScore = scoreDirectCMYKValues(bestC, next, bestY, bestK, targetLab, scoreContext);
                        if (nextScore < bestScore) {
                            bestM = next;
                            bestScore = nextScore;
                            dirM = -dirM;
                            improved = true;
                        }
                    }
                } else if (id === 2) {
                    next = clampPct(bestY + step * dirY);
                    if (next !== bestY) {
                        nextScore = scoreDirectCMYKValues(bestC, bestM, next, bestK, targetLab, scoreContext);
                        if (nextScore < bestScore) {
                            bestY = next;
                            bestScore = nextScore;
                            improved = true;
                            continue;
                        }
                    }
                    next = clampPct(bestY - step * dirY);
                    if (next !== bestY) {
                        nextScore = scoreDirectCMYKValues(bestC, bestM, next, bestK, targetLab, scoreContext);
                        if (nextScore < bestScore) {
                            bestY = next;
                            bestScore = nextScore;
                            dirY = -dirY;
                            improved = true;
                        }
                    }
                } else {
                    next = clampPct(bestK + step * dirK);
                    if (next !== bestK) {
                        nextScore = scoreDirectCMYKValues(bestC, bestM, bestY, next, targetLab, scoreContext);
                        if (nextScore < bestScore) {
                            bestK = next;
                            bestScore = nextScore;
                            improved = true;
                            continue;
                        }
                    }
                    next = clampPct(bestK - step * dirK);
                    if (next !== bestK) {
                        nextScore = scoreDirectCMYKValues(bestC, bestM, bestY, next, targetLab, scoreContext);
                        if (nextScore < bestScore) {
                            bestK = next;
                            bestScore = nextScore;
                            dirK = -dirK;
                            improved = true;
                        }
                    }
                }
            }
            if (!improved) break;
        }
    }

    return makeDirectCandidateFromValues(bestC, bestM, bestY, bestK, info, bestScore);
}

function refineIntegerDirectCandidate(candidate, targetLab, passes, scoreContext) {
    if (passes == null) passes = DIRECT_INTEGER_REFINE_PASSES;
    var info = candidate.patternInfo || getDirectPatternInfo(candidate.pattern);
    var ids = info.channelIds;
    var bestC = roundCMYKValue(candidate.c, false);
    var bestM = roundCMYKValue(candidate.m, false);
    var bestY = roundCMYKValue(candidate.y, false);
    var bestK = roundCMYKValue(candidate.k, false);
    var bestScore = candidate.score;
    if (bestScore == null) {
        bestScore = scoreDirectCMYKValues(bestC, bestM, bestY, bestK, targetLab, scoreContext);
    }

    for (var pass = 0; pass < passes; pass++) {
        var improved = false;
        for (var ci = 0; ci < ids.length; ci++) {
            var id = ids[ci];
            var next;
            var nextScore;

            if (id === 0) {
                next = Math.round(clampPct(bestC + 1));
                if (next !== bestC) {
                    nextScore = scoreDirectCMYKValues(next, bestM, bestY, bestK, targetLab, scoreContext);
                    if (nextScore < bestScore) {
                        bestC = next;
                        bestScore = nextScore;
                        improved = true;
                        continue;
                    }
                }
                next = Math.round(clampPct(bestC - 1));
                if (next !== bestC) {
                    nextScore = scoreDirectCMYKValues(next, bestM, bestY, bestK, targetLab, scoreContext);
                    if (nextScore < bestScore) {
                        bestC = next;
                        bestScore = nextScore;
                        improved = true;
                    }
                }
            } else if (id === 1) {
                next = Math.round(clampPct(bestM + 1));
                if (next !== bestM) {
                    nextScore = scoreDirectCMYKValues(bestC, next, bestY, bestK, targetLab, scoreContext);
                    if (nextScore < bestScore) {
                        bestM = next;
                        bestScore = nextScore;
                        improved = true;
                        continue;
                    }
                }
                next = Math.round(clampPct(bestM - 1));
                if (next !== bestM) {
                    nextScore = scoreDirectCMYKValues(bestC, next, bestY, bestK, targetLab, scoreContext);
                    if (nextScore < bestScore) {
                        bestM = next;
                        bestScore = nextScore;
                        improved = true;
                    }
                }
            } else if (id === 2) {
                next = Math.round(clampPct(bestY + 1));
                if (next !== bestY) {
                    nextScore = scoreDirectCMYKValues(bestC, bestM, next, bestK, targetLab, scoreContext);
                    if (nextScore < bestScore) {
                        bestY = next;
                        bestScore = nextScore;
                        improved = true;
                        continue;
                    }
                }
                next = Math.round(clampPct(bestY - 1));
                if (next !== bestY) {
                    nextScore = scoreDirectCMYKValues(bestC, bestM, next, bestK, targetLab, scoreContext);
                    if (nextScore < bestScore) {
                        bestY = next;
                        bestScore = nextScore;
                        improved = true;
                    }
                }
            } else {
                next = Math.round(clampPct(bestK + 1));
                if (next !== bestK) {
                    nextScore = scoreDirectCMYKValues(bestC, bestM, bestY, next, targetLab, scoreContext);
                    if (nextScore < bestScore) {
                        bestK = next;
                        bestScore = nextScore;
                        improved = true;
                        continue;
                    }
                }
                next = Math.round(clampPct(bestK - 1));
                if (next !== bestK) {
                    nextScore = scoreDirectCMYKValues(bestC, bestM, bestY, next, targetLab, scoreContext);
                    if (nextScore < bestScore) {
                        bestK = next;
                        bestScore = nextScore;
                        improved = true;
                    }
                }
            }
        }
        if (!improved) break;
    }

    return makeDirectCandidateFromValues(bestC, bestM, bestY, bestK, info, bestScore);
}

function directPatternPriority(info) {
    if (!info) return 99;
    if (info.pattern === 'K') return 0;
    if (info.pattern === 'C') return 1;
    if (info.pattern === 'M') return 2;
    if (info.pattern === 'Y') return 3;
    if (info.pattern === 'CM') return 4;
    if (info.pattern === 'MY') return 5;
    if (info.pattern === 'YC') return 6;
    return 99;
}

function isBetterDirectCandidate(candidate, best) {
    if (!best) return true;
    if (candidate.score < best.score) return true;
    return candidate.score === best.score &&
        directPatternPriority(candidate.patternInfo) < directPatternPriority(best.patternInfo);
}

function searchDirectPatternInfos(inputCMYK, targetLab, patternInfos, passesPerStep, scoreContext, initialBest) {
    var best = initialBest || null;
    for (var i = 0; i < patternInfos.length; i++) {
        var info = patternInfos[i];
        if (info.pattern === 'K' && !isDirectKOnlyDecisionArea(targetLab)) continue;
        var seeds = buildDirectPatternSeeds(inputCMYK, targetLab, info);
        for (var si = 0; si < seeds.length; si++) {
            var candidate = makeDirectCandidateFromCMYK(seeds[si], info);
            var refined = refineDirectCandidate(candidate, targetLab, passesPerStep, scoreContext);
            if (isBetterDirectCandidate(refined, best)) {
                best = refined;
            }
        }
    }
    return best;
}

function selectDirectSingleFallbackInfos(baseResult) {
    if (!baseResult || baseResult.dE < DIRECT_SINGLE_FALLBACK_DE_MIN) return [];

    var values = [
        { value: baseResult.c, info: DIRECT_SINGLE_PATTERN_INFOS[0] },
        { value: baseResult.m, info: DIRECT_SINGLE_PATTERN_INFOS[1] },
        { value: baseResult.y, info: DIRECT_SINGLE_PATTERN_INFOS[2] }
    ];
    values.sort(function (a, b) {
        if (a.value !== b.value) return b.value - a.value;
        return directPatternPriority(a.info) - directPatternPriority(b.info);
    });

    var primary = values[0].value;
    var secondaryTotal = values[1].value + values[2].value;
    if (primary <= ZERO_THR || secondaryTotal > ZERO_THR * 2) return [];

    var selected = [values[0].info];
    if (values[1].value === primary) selected.push(values[1].info);
    return selected;
}

function adjustDirectPatternedWithPasses(inputCMYK, targetLab, passesPerStep, integerPasses, scoreContext) {
    var baseBest = searchDirectPatternInfos(
        inputCMYK,
        targetLab,
        DIRECT_BASE_PATTERN_INFOS,
        passesPerStep,
        scoreContext,
        null
    );
    if (!baseBest) return null;

    var baseFinal = finalizeCMYK(baseBest);
    var baseResult = makeLabResultFromCMYK(baseFinal, targetLab);
    var singleInfos = selectDirectSingleFallbackInfos(baseResult);
    var best = baseBest;

    if (singleInfos.length > 0) {
        best = searchDirectPatternInfos(
            inputCMYK,
            targetLab,
            singleInfos,
            passesPerStep,
            scoreContext,
            baseBest
        );
    }

    var integerBest = refineIntegerDirectCandidate(best, targetLab, integerPasses, scoreContext);
    var finalCMYK = finalizeCMYK(integerBest);
    if (isSameCMYK(finalCMYK, baseFinal)) return baseResult;
    return makeLabResultFromCMYK(finalCMYK, targetLab);
}

function adjustDirectPatterned(inputCMYK, targetLab) {
    var scoreContext = makeDirectScoreContext(targetLab);
    var result = adjustDirectPatternedWithPasses(
        inputCMYK,
        targetLab,
        DIRECT_REFINE_PASSES_PER_STEP,
        DIRECT_INTEGER_REFINE_PASSES,
        scoreContext
    );
    if (!result) return null;

    if (isDirectKOnlyDecisionArea(targetLab)) {
        var kOnly = refineKOnly(targetLab, scoreContext);
        if (shouldPreferDirectKOnlyDark(targetLab, result, kOnly, scoreContext)) return kOnly;
    }

    return result;
}

function shouldPreferDirectKOnlyDark(decisionLab, bestResult, kOnlyResult, scoreContext) {
    if (!isDirectKOnlyDecisionArea(decisionLab)) return false;

    var kWeight = scoreContext ? scoreContext.kWeight : directKPreferenceWeight(decisionLab);
    var curve = Math.pow(kWeight, 0.75);
    var deLimit = DIRECT_K_ONLY_DARK_BASE_DE + DIRECT_K_ONLY_DARK_CURVE_DE * curve;
    var extraLimit = DIRECT_K_ONLY_DARK_BASE_EXTRA_DE + DIRECT_K_ONLY_DARK_CURVE_EXTRA_DE * curve;

    return kOnlyResult.dE <= deLimit && (kOnlyResult.dE - bestResult.dE) <= extraLimit;
}

function isDirectKOnlyDecisionArea(decisionLab) {
    if (labChroma(decisionLab) > DIRECT_K_ONLY_DARK_CHROMA_MAX) return false;
    return decisionLab.L <= DIRECT_K_ONLY_DARK_L_MAX;
}

function makeColorProcessResult(changed, reason, out, spot) {
    var res = {
        changed: changed
    };
    if (reason) res.reason = reason;
    if (out) res.out = out;
    if (spot) res.spot = spot;
    return res;
}

function isSameCMYK(a, b) {
    return a.c === b.c && a.m === b.m && a.y === b.y && a.k === b.k;
}

function getCachedAdjustedResult(orig, key) {
    var cached = cacheGetResult(orig, key);
    if (!cached) return null;

    cacheHitCount++;
    return makeColorProcessResult(cached.changed, cached.reason, cached.out);
}

function cacheAdjustedResult(orig, result, key) {
    cachePutResult(orig, result, key);
    return result;
}

function computeAdjustedResult(orig, key) {
    try {
        var labA = cmykToLab(orig.c, orig.m, orig.y, orig.k, key);
        var targetLab = (SATURATION_BOOST_ENABLED && SATURATION_BOOST_PCT > 0) ? applySaturationBoostToLab(labA, SATURATION_BOOST_PCT) : labA;
        var kBoostResult = buildKBoostResult(targetLab);

        if (kBoostResult) {
            var kBoostOut = finalizeCMYK(kBoostResult);
            if (!shouldProtectLightColorFromKBalance(orig, kBoostOut, targetLab)) {
                if (isSameCMYK(orig, kBoostOut)) {
                    return cacheAdjustedResult(orig, makeColorProcessResult(false, 'same'), key);
                }
                return cacheAdjustedResult(orig, makeColorProcessResult(true, null, kBoostOut), key);
            }
        }

        var adj = adjustDirectPatterned(orig, targetLab);
        if (!adj) {
            return cacheAdjustedResult(orig, makeColorProcessResult(false, 'noCandidate'), key);
        }

        adj = applyCMYKBalance(adj, targetLab);

        var finalOut = finalizeCMYK(adj);
        if (isSameCMYK(orig, finalOut)) {
            return cacheAdjustedResult(orig, makeColorProcessResult(false, 'same'), key);
        }
        return cacheAdjustedResult(orig, makeColorProcessResult(true, null, finalOut), key);
    } finally {
        trimLabCacheAfterSearch();
    }
}

function buildAdjustedColorResult(orig) {
    resultCacheLookupCount++;
    var key = cacheKeyFromCMYK(orig.c, orig.m, orig.y, orig.k);
    var cachedResult = getCachedAdjustedResult(orig, key);
    return cachedResult || computeAdjustedResult(orig, key);
}

function processedSpotStateResult(state) {
    if (!state) return null;
    if (typeof state.changed !== 'undefined') return state;
    return makeColorProcessResult(false, state.reason);
}

function processSpotColorObject(sp, key, orig) {
    var spotResult = buildAdjustedColorResult(orig);
    if (AVOID_AUTO_BLACK_OVERPRINT_ENABLED && spotResult.changed &&
        (isK100CMYK(spotResult.out) || isAutoBlackOverprintCMYK(spotResult.out)) && isAutoBlackOverprintCMYK(orig)) {
        // 全変換オプションの結果を確認してから、専用色のY値が整数化や閾値処理で変わるのを防ぐ。
        try {
            if (isAutoBlackOverprintDefinition(sp.name, orig)) {
                markProcessedSpot(key, { reason: null });
                return makeColorProcessResult(false, 'same');
            }
        } catch (nameError) { }
    }
    if (!spotResult.changed) {
        var unchangedState = {
            reason: spotResult.reason === 'same' ? null : spotResult.reason
        };
        markProcessedSpot(key, unchangedState);
        return spotResult;
    }

    var originalName = null;
    try {
        originalName = sp.name;
    } catch (nameReadError) { }
    var convertedSpot = null;
    try {
        var doc = colorDocument || app.activeDocument;
        convertedSpot = doc.spots.add();
        convertedSpot.colorType = ColorModel.PROCESS;
        convertedSpot.color = makeCMYK(spotResult.out.c, spotResult.out.m, spotResult.out.y, spotResult.out.k);
    } catch (e) {
        if (convertedSpot) {
            try { convertedSpot.remove(); } catch (removeError) { }
        }
        if (isUserCancelledError(e)) throw e;
        var failedState = {
            reason: 'spotWriteFailed'
        };
        markProcessedSpot(key, failedState);
        return makeColorProcessResult(false, failedState.reason);
    }

    var result = makeColorProcessResult(true, null, spotResult.out, convertedSpot);
    result.resource = trackColorResource(convertedSpot);
    markProcessedSpot(key, result);
    markProcessedSpot(spotKey(convertedSpot), makeColorProcessResult(false, 'same'));
    var assignedName = null;
    try { assignedName = convertedSpot.name; } catch (nameError) { }
    queueSpotRename(convertedSpot, assignedName, spotResult.out, originalName, result.resource);
    return result;
}

function processSpotColor(color) {
    var sp;
    var key;
    var baseColor;
    var baseType;
    var orig;
    try {
        sp = color.spot;
        if (!sp) return makeColorProcessResult(false, 'nonCMYK');
        key = spotKey(sp);
        var priorState = key ? processedSpotMap[key] : null;
        if (priorState) return processedSpotStateResult(priorState);
        baseColor = sp.color;
        baseType = baseColor ? String(baseColor.typename) : "";
        if (baseType === 'GrayColor') {
            markProcessedSpot(key, {
                reason: null
            });
            return makeColorProcessResult(false, 'ignoredGray');
        }
        if (sp.colorType !== ColorModel.PROCESS || baseType !== 'CMYKColor') {
            markProcessedSpot(key, {
                reason: 'nonCMYK'
            });
            return makeColorProcessResult(false, 'nonCMYK');
        }
        orig = readCMYKValues(baseColor);
    } catch (e) {
        if (sp && key) {
            markProcessedSpot(key, {
                reason: 'colorReadFailed'
            });
        }
        return makeColorProcessResult(false, 'colorReadFailed');
    }
    return processSpotColorObject(sp, key, orig);
}

// 単一カラー（CMYK/SpotColor）を処理 - 詳細な結果を返す
function processColorObject(color, typeName) {
    if (!color) return makeColorProcessResult(false, 'same');
    if (!typeName) {
        try {
            typeName = String(color.typename);
        } catch (e) {
            return makeColorProcessResult(false, 'colorReadFailed');
        }
    }

    if (typeName === 'NoColor') return makeColorProcessResult(false, 'ignoredNoColor');
    if (typeName === 'GrayColor') return makeColorProcessResult(false, 'ignoredGray');
    if (typeName === 'PatternColor') return makeColorProcessResult(false, 'patternColor');
    if (typeName === 'SpotColor') return processSpotColor(color);
    if (typeName !== 'CMYKColor') return makeColorProcessResult(false, 'nonCMYK');

    var orig;
    try {
        orig = readCMYKValues(color);
    } catch (e2) {
        return makeColorProcessResult(false, 'colorReadFailed');
    }
    return buildAdjustedColorResult(orig);
}

function isIgnoredColorProcessReason(reason) {
    return !reason ||
        reason === 'same' ||
        reason === 'ignoredGray' ||
        reason === 'ignoredNoColor';
}

function makeReplacementColor(source, result) {
    if (result.spot) {
        var spotColor = new SpotColor();
        spotColor.spot = result.spot;
        spotColor.tint = source.tint;
        return spotColor;
    }
    if (result.gradient) {
        var gradientColor = new GradientColor();
        gradientColor.gradient = result.gradient;
        gradientColor.origin = [source.origin[0], source.origin[1]];
        gradientColor.length = source.length;
        gradientColor.angle = source.angle;
        gradientColor.hiliteAngle = source.hiliteAngle;
        gradientColor.hiliteLength = source.hiliteLength;
        gradientColor.matrix = source.matrix;
        return gradientColor;
    }
    return makeCMYK(result.out.c, result.out.m, result.out.y, result.out.k);
}

function applyColorResultToProperty(target, propName, res, entry, sourceColor) {
    if (res && !isIgnoredColorProcessReason(res.reason)) {
        countSkip(entry, res.reason);
    }
    if (!res || !res.changed) return 0;
    try {
        target[propName] = makeReplacementColor(sourceColor, res);
        retainColorResource(res.resource);
    } catch (e) {
        preserveColorResource(res.resource);
        if (isUserCancelledError(e)) throw e;
        countSkip(entry, 'colorWriteFailed');
        return 0;
    }
    return res.changes || 1;
}

function snapshotPaintColor(color, typeName) {
    if (typeName === 'CMYKColor') {
        return { typename: typeName, cyan: color.cyan, magenta: color.magenta,
            yellow: color.yellow, black: color.black };
    }
    if (typeName === 'SpotColor') {
        return { typename: typeName, spot: color.spot, tint: color.tint };
    }
    return color;
}

function readColorProperty(target, propName) {
    try {
        var color = target[propName];
        var typeName = color ? String(color.typename) : '';
        return { color: snapshotPaintColor(color, typeName), typeName: typeName };
    } catch (e) {
        if (isUserCancelledError(e)) throw e;
        return { reason: 'colorReadFailed' };
    }
}

function processColorPropertyCore(target, propName, allowGradient, entry, source, selectionTask) {
    source = source || readColorProperty(target, propName);
    if (source.reason) {
        countSkip(entry, 'colorReadFailed');
        return 0;
    }
    var col = source.color;
    var typeName = source.typeName;
    if (!col) return 0;
    var res = allowGradient && typeName === 'GradientColor' ?
        processGradientColor(col) : processColorObject(col, typeName);
    var changed = applyColorResultToProperty(target, propName, res, entry, col);
    if (AVOID_AUTO_BLACK_OVERPRINT_ENABLED &&
        (typeName === 'CMYKColor' || typeName === 'SpotColor' || typeName === 'GrayColor') &&
        (changed > 0 || (res && !res.changed && isIgnoredColorProcessReason(res.reason)))) {
        // 単色の使用箇所だけを保持する。共有グラデーションの停止点は変更しない。
        queueAutoBlackOverprintTask(target, propName, entry, changed > 0, changed > 0 ? res.resource : null, selectionTask);
    }
    return changed;
}

// 元の定義から変換済みの定義を作り、各使用箇所への適用時に参照数を数える。
function processGradientColor(gradColor) {
    var g;
    var key;
    try {
        g = gradColor.gradient;
        key = gradientKey(g);
    } catch (e) {
        if (isUserCancelledError(e)) throw e;
        return makeColorProcessResult(false, 'gradientStopFailed');
    }
    var priorState = key ? processedGradientMap[key] : null;
    if (priorState) return priorState;
    var sourceStops = [];
    var gradientType;
    try {
        gradientType = g.type;
        var stops = g.gradientStops;
        var stopCount = stops.length;
        if (stopCount < 2) throw new Error('Gradient needs at least two stops');
        for (var s = 0; s < stopCount; s++) {
            checkpointProgress();
            var stop = stops[s];
            var stopColor = stop.color;
            sourceStops.push({
                color: stopColor, source: snapshotPaintColor(stopColor, stopColor ? String(stopColor.typename) : ''),
                rampPoint: stop.rampPoint,
                midPoint: stop.midPoint, opacity: stop.opacity
            });
        }
    } catch (e2) {
        if (isUserCancelledError(e2)) throw e2;
        var readFailure = makeColorProcessResult(false, 'gradientStopFailed');
        if (key) processedGradientMap[key] = readFailure;
        return readFailure;
    }
    var changes = 0;
    var reason = null;
    var dependencies = [];
    for (var i = 0; i < sourceStops.length; i++) {
        checkpointProgress();
        var sourceStop = sourceStops[i];
        try {
            var converted = processColorObject(sourceStop.source);
            if (!reason && !isIgnoredColorProcessReason(converted.reason)) reason = converted.reason;
            if (converted.changed) {
                sourceStop.color = makeReplacementColor(sourceStop.source, converted);
                if (converted.resource) dependencies.push(converted.resource);
                changes++;
            }
        } catch (colorError) {
            if (isUserCancelledError(colorError)) throw colorError;
            if (!reason) reason = 'gradientStopFailed';
        }
    }
    var result = makeColorProcessResult(false, reason);
    var gradient = null;
    if (changes > 0) {
        try {
            var doc = colorDocument || app.activeDocument;
            gradient = doc.gradients.add();
            gradient.type = gradientType;
            var destinationStops = gradient.gradientStops;
            while (destinationStops.length < sourceStops.length) destinationStops.add();
            for (var d = 0; d < sourceStops.length; d++) {
                checkpointProgress();
                var destination = destinationStops[d];
                var original = sourceStops[d];
                destination.rampPoint = original.rampPoint;
                destination.midPoint = original.midPoint;
                destination.opacity = original.opacity;
                destination.color = original.color;
            }
            result = makeColorProcessResult(true, reason);
            result.gradient = gradient;
            result.changes = changes;
            result.resource = trackColorResource(gradient, dependencies);
            processedGradientMap[gradientKey(gradient)] = makeColorProcessResult(false, 'same');
        } catch (e3) {
            if (gradient) {
                try { gradient.remove(); } catch (removeError) { }
            }
            if (isUserCancelledError(e3)) throw e3;
            result = makeColorProcessResult(false, 'gradientWriteFailed');
        }
    }
    if (key) processedGradientMap[key] = result;
    return result;
}

function makeTextSubRange(tf, startIndex, endIndex) {
    try {
        var range = tf.textRange;
        range.end = endIndex;
        range.start = startIndex;
        if (range.start !== startIndex || range.end !== endIndex) return null;
        return range;
    } catch (e) {
        return null;
    }
}

function readTextRunValue(tf, startIndex, endIndex) {
    var probe = makeTextSubRange(tf, startIndex, endIndex);
    if (!probe) return null;
    try {
        var value = Number(probe.getTextRunLength());
        return isNaN(value) ? null : value;
    } catch (e) {
        return null;
    }
}

function collectTextRunSpecs(tf, heartbeat) {
    var fullRange;
    var frameStart;
    var frameEnd;
    try {
        fullRange = tf.textRange;
        frameStart = Number(fullRange.start);
        frameEnd = Number(fullRange.end);
    } catch (e) {
        return null;
    }
    if (isNaN(frameStart) || isNaN(frameEnd) || frameEnd < frameStart) return null;

    var runValueMode = null;
    if (frameEnd > frameStart) {
        if (heartbeat) heartbeat();
        var tailValue = readTextRunValue(tf, frameEnd - 1, frameEnd);
        if (tailValue === frameEnd && frameEnd !== 1) {
            runValueMode = 'absolute';
        } else if (tailValue === 1) {
            runValueMode = 'length';
        }
    }

    var runs = [];
    var cursor = frameStart;
    while (cursor < frameEnd) {
        if (heartbeat) heartbeat();
        var runValue = readTextRunValue(tf, cursor, frameEnd);
        if (runValue == null) return null;
        var runEnd;
        if (runValueMode === 'absolute') {
            if (runValue <= cursor || runValue > frameEnd) return null;
            runEnd = runValue;
        } else if (runValueMode === 'length') {
            if (runValue < 1 || cursor + runValue > frameEnd) return null;
            runEnd = cursor + runValue;
        } else {
            var absoluteEnd = (runValue > cursor && runValue <= frameEnd) ? runValue : null;
            var lengthEnd = (runValue >= 1 && cursor + runValue <= frameEnd) ? cursor + runValue : null;
            if (absoluteEnd == null && lengthEnd == null) return null;
            if (absoluteEnd == null) {
                runValueMode = 'length';
                runEnd = lengthEnd;
            } else if (lengthEnd == null) {
                runValueMode = 'absolute';
                runEnd = absoluteEnd;
            } else {
                runEnd = absoluteEnd;
            }
        }
        runs.push({
            start: cursor,
            end: runEnd
        });
        cursor = runEnd;
    }
    return runs;
}

function addTextColorTasks(entry, tf, heartbeat) {
    var runs = collectTextRunSpecs(tf, heartbeat);
    if (!runs) {
        entry.tasks.push({
            kind: 'scanFailure',
            reason: 'textAttributesReadFailed',
            steps: 1
        });
        return;
    }
    for (var i = 0, n = runs.length; i < n; i++) {
        entry.tasks.push({
            kind: 'textRun',
            start: runs[i].start,
            end: runs[i].end,
            steps: 2
        });
    }
}

function walkSelectionArtItems(visitor, unsupportedVisitor, heartbeat) {
    var doc = app.activeDocument;
    var selection = doc.selection;
    var count = selection ? selection.length : 0;
    if (count === 0) return false;
    var references = [];
    // 1: 訪問済み、2: 処理対象へ登録済み、4: 未対応として登録済み。
    var states = {};
    var parents = {};
    var owners = {};
    var scope = {};
    // 全要素のノードを保持せず、未処理の要素と既知の所属だけを並行する配列に積む。
    var stack = [];
    var stackKeys = [];
    var stackOwners = [];
    var stackOwnerKeys = [];
    var pending = [];
    var pendingGroups = {};
    var pendingCompounds = {};
    var protectedBranches = {};

    function itemKey(item) {
        return artItemKey(item, references);
    }

    function parentOf(item, key) {
        if (typeof parents[key] !== 'undefined') return parents[key];
        var parent = null;
        try { parent = item.parent || null; } catch (e) {
            if (isUserCancelledError(e)) throw e;
            return undefined;
        }
        parents[key] = parent;
        return parent;
    }

    // Illustrator can report locked and hidden descendants as selected when
    // their parent group is selected. Recovery scans can also reach a child
    // without visiting its parent, so cache the entire ancestor decision.
    function isProtectedBranch(item, key) {
        var chain = [], seen = {}, blocked = false;
        while (item && item !== doc) {
            if (typeof protectedBranches[key] !== 'undefined') {
                blocked = protectedBranches[key];
                break;
            }
            if (seen[key]) { blocked = true; break; }
            seen[key] = true;
            chain.push(key);
            try {
                if (item.locked || item.hidden || (item.typename === 'Layer' && item.visible === false)) {
                    blocked = true;
                    break;
                }
            } catch (e) {
                if (isUserCancelledError(e)) throw e;
                blocked = true;
                break;
            }
            item = parentOf(item, key);
            if (typeof item === 'undefined') { blocked = true; break; }
            if (item) key = itemKey(item);
        }
        for (var i = 0; i < chain.length; ++i) protectedBranches[chain[i]] = blocked;
        return blocked;
    }

    function compoundOwner(item, knownKey) {
        var key = knownKey || itemKey(item);
        if (typeof owners[key] !== 'undefined') return owners[key];
        var path = [];
        var seen = {};
        var owner = null;
        while (item) {
            if (heartbeat) heartbeat();
            if (typeof owners[key] !== 'undefined') { owner = owners[key]; break; }
            if (seen[key]) break;
            seen[key] = true;
            path.push(key);
            var type = '';
            try { type = String(item.typename); } catch (e) {
                if (isUserCancelledError(e)) throw e;
                item = undefined;
                break;
            }
            if (type === 'CompoundPathItem') { owner = item; break; }
            if (type === 'Document' || type === 'Layer') break;
            item = parentOf(item, key);
            if (item) key = itemKey(item);
        }
        if (typeof item !== 'undefined') {
            for (var p = 0; p < path.length; p++) owners[path[p]] = owner;
        }
        return owner;
    }

    function pathOwner(item, key) {
        if (typeof owners[key] !== 'undefined') return owners[key];
        var parent = parents[key];
        if (typeof parent === 'undefined') {
            try { parent = item.parent; } catch (e) {
                if (isUserCancelledError(e)) throw e;
                return null;
            }
        }
        return parent ? compoundOwner(parent) : null;
    }

    function belongsToSelection(item) {
        var path = [];
        var seen = {};
        var included = false;
        while (item) {
            if (heartbeat) heartbeat();
            var key = itemKey(item);
            if (typeof scope[key] !== 'undefined') { included = scope[key]; break; }
            if (seen[key]) break;
            seen[key] = true;
            path.push(key);
            item = parentOf(item, key);
        }
        if (typeof item !== 'undefined') {
            for (var p = 0; p < path.length; p++) scope[path[p]] = included;
        }
        return included;
    }

    function report(item, knownKey) {
        var key = knownKey || itemKey(item);
        if (states[key] & 4) return;
        states[key] = (states[key] || 0) | 4;
        if (unsupportedVisitor) unsupportedVisitor(item);
    }

    function emit(item, type, owner, knownKey) {
        var key = knownKey || itemKey(owner);
        if (states[key] & 2) return;
        states[key] = (states[key] || 0) | 2;
        visitor(item, type, owner);
    }

    function readCollection(item, property, receive, reverse) {
        var length = -1;
        var failed = false;
        var collection;
        try {
            collection = item[property];
            length = collection.length;
            if (typeof length !== 'number' || !isFinite(length) || length < 0) throw new Error('Invalid collection');
        } catch (e) {
            if (isUserCancelledError(e)) throw e;
            return { length: -1, failed: true };
        }
        for (var c = 0; c < length; c++) {
            if (heartbeat) heartbeat();
            var child;
            try {
                var index = reverse ? length - 1 - c : c;
                child = collection[index];
                if (!child) throw new Error('Unavailable child');
            } catch (e2) {
                if (isUserCancelledError(e2)) throw e2;
                failed = true;
                continue;
            }
            if (receive(child) === false) break;
        }
        return { length: length, failed: failed };
    }

    function walkGroup(item, key, owner, ownerKey) {
        var start = stack.length;
        var length = -1;
        var failed = false;
        var collection;
        try {
            collection = item.pageItems;
            length = collection.length;
            if (typeof length !== 'number' || !isFinite(length) || length < 0) throw new Error('Invalid collection');
        } catch (e) {
            if (isUserCancelledError(e)) throw e;
            length = -1;
            failed = true;
        }
        // 逆順に積み、取り出す順序は従来どおりにする。正常時は中間の子一覧を作らない。
        for (var i = length - 1; i >= 0; i--) {
            if (heartbeat) heartbeat();
            var child;
            try {
                child = collection[i];
                if (!child) throw new Error('Unavailable child');
            } catch (e2) {
                if (isUserCancelledError(e2)) throw e2;
                failed = true;
                continue;
            }
            stack.push(child);
            stackKeys.push(itemKey(child));
            stackOwners.push(owner);
            stackOwnerKeys.push(ownerKey);
        }
        var emptyClip = false;
        try { emptyClip = length === 0 && item.clipped === true; } catch (e3) { }
        if (!failed && !emptyClip) return;

        // 取得不能な子がある場合だけ、重複確認表と型別コレクションで補完する。
        var found = {};
        var foundCount = 0;
        for (var s = start; s < stack.length; s++) {
            if (!found[stackKeys[s]]) {
                found[stackKeys[s]] = true;
                foundCount++;
            }
        }
        var collections = ['pathItems', 'groupItems', 'compoundPathItems', 'textFrames', 'meshItems', 'placedItems',
            'rasterItems', 'pluginItems', 'symbolItems', 'graphItems', 'nonNativeItems', 'legacyTextItems'];
        function addMissingChild(child) {
            var childKey = itemKey(child);
            var parent = parentOf(child, childKey);
            if (!parent || itemKey(parent) !== key || found[childKey]) return;
            found[childKey] = true;
            foundCount++;
            // 補完した子は、先に取得できた子の後で処理する。
            stack.splice(start, 0, child);
            stackKeys.splice(start, 0, childKey);
            stackOwners.splice(start, 0, owner);
            stackOwnerKeys.splice(start, 0, ownerKey);
        }
        for (var c = 0; c < collections.length; c++) {
            readCollection(item, collections[c], addMissingChild);
        }
        var expected = emptyClip ? -1 : length;
        if (expected < 0 || foundCount < expected) {
            var record = { item: item, key: key, type: 'GroupItem', expected: expected, found: found, count: foundCount };
            pending.push(record);
            pendingGroups[key] = record;
        }
    }

    function walkCompound(item, key) {
        var representative = null;
        // 最初に取得できたPathItemを代表とする。取得不能な添字の後も調べる。
        readCollection(item, 'pathItems', function (child) {
            try {
                if (child.typename === 'PathItem') { representative = child; return false; }
                else {
                    stack.push(child);
                    stackKeys.push(null);
                    stackOwners.push(item);
                    stackOwnerKeys.push(key);
                }
            } catch (e2) { if (isUserCancelledError(e2)) throw e2; }
        });
        if (representative) {
            emit(representative, 'PathItem', item, key);
        } else {
            pending.push({ item: item, key: key, type: 'CompoundPathItem' });
            pendingCompounds[key] = item;
        }
    }

    function drainStack() {
        while (stack.length) {
            if (heartbeat) heartbeat();
            var item = stack.pop();
            var key = stackKeys.pop() || itemKey(item);
            var owner = stackOwners.pop();
            var ownerKey = stackOwnerKeys.pop();
            if (states[key] & 1) continue;
            states[key] = (states[key] || 0) | 1;
            if (isProtectedBranch(item, key)) continue;
            var type;
            try { type = String(item.typename); } catch (e) {
                if (isUserCancelledError(e)) throw e;
                report(item, key);
                continue;
            }

            if (type === 'GroupItem') {
                if (typeof owner === 'undefined') {
                    owner = compoundOwner(item, key);
                    ownerKey = owner ? itemKey(owner) : null;
                }
                walkGroup(item, key, owner, ownerKey);
            } else if (type === 'CompoundPathItem') {
                walkCompound(item, key);
            } else if (type === 'PathItem') {
                if (typeof owner === 'undefined') {
                    owner = pathOwner(item, key);
                    ownerKey = owner ? itemKey(owner) : key;
                }
                emit(item, type, owner || item, owner ? ownerKey : key);
            } else if (type === 'TextFrame') {
                emit(item, type, item, key);
            } else {
                report(item, key);
            }
        }
    }

    function hasPendingRecovery() {
        for (var p = 0; p < pending.length; p++) {
            var record = pending[p];
            if (record.type === 'CompoundPathItem') {
                if (!(states[record.key] & 2)) return true;
            } else if (record.expected < 0 || record.count < record.expected) {
                return true;
            }
        }
        return false;
    }

    function recoverDocumentItem(item) {
        if (!belongsToSelection(item)) return;
        var key = itemKey(item);
        var parent = parentOf(item, key);
        var group = parent ? pendingGroups[itemKey(parent)] : null;
        if (group && !group.found[key]) {
            group.found[key] = true;
            group.count++;
        }
        if (!(states[key] & 1)) {
            stack.push(item);
            stackKeys.push(key);
            stackOwners.push(undefined);
            stackOwnerKeys.push(null);
            drainStack();
        }
        return hasPendingRecovery();
    }
    for (var i = 0; i < count; i++) {
        if (heartbeat) heartbeat();
        var selected = selection[i];
        if (!selected) continue;
        var selectedKey = itemKey(selected);
        var owner = compoundOwner(selected, selectedKey);
        var root = owner || selected;
        var rootKey = owner ? itemKey(owner) : selectedKey;
        scope[rootKey] = true;
        stack.push(root);
        stackKeys.push(rootKey);
        stackOwners.push(owners[rootKey]);
        stackOwnerKeys.push(owner ? rootKey : null);
    }
    stack.reverse();
    stackKeys.reverse();
    stackOwners.reverse();
    stackOwnerKeys.reverse();
    drainStack();
    var needsCompoundRecovery = false;
    for (var p = 0; p < pending.length; p++) {
        var record = pending[p];
        if (record.type === 'CompoundPathItem' && !(states[record.key] & 2)) {
            needsCompoundRecovery = true;
            break;
        }
    }
    var recoveryGroups = null;
    if (needsCompoundRecovery) {
        // pathItemsが空の複合パスは、その直下のグループから内部を取得する。
        // UUIDが一致する親だけを扱い、必要な対象が揃った時点で終了する。
        recoveryGroups = [];
        var lastParent = null;
        var lastParentKey = null;
        readCollection(doc, 'groupItems', function (item) {
            recoveryGroups.push(item);
            var parent;
            try {
                parent = item.parent;
            } catch (e) {
                if (isUserCancelledError(e)) throw e;
                return;
            }
            if (!parent) return;
            if (parent !== lastParent) {
                lastParentKey = itemKey(parent);
                // 取得失敗時は、次の参照でUUIDを再確認できるようにする。
                lastParent = lastParentKey.indexOf('uuid:') === 0 ? parent : null;
            }
            var compound = pendingCompounds[lastParentKey];
            if (!compound || (states[lastParentKey] & 2)) return;
            var key = itemKey(item);
            parents[key] = compound;
            stack.push(item);
            stackKeys.push(key);
            stackOwners.push(compound);
            stackOwnerKeys.push(lastParentKey);
            drainStack();
            return hasPendingRecovery();
        }, true);
    }
    if (hasPendingRecovery()) {
        // 取得できない対象が残る場合に文書側の一覧を補完する。
        // グループ一覧は既に取得した参照を使い、各一覧の読み取りを一回に抑える。
        var documentCollections = ['pageItems', 'pathItems', 'groupItems'];
        for (var d = 0; d < documentCollections.length && hasPendingRecovery(); d++) {
            var property = documentCollections[d];
            var source = property === 'groupItems' && recoveryGroups ? { groupItems: recoveryGroups } : doc;
            readCollection(source, property, recoverDocumentItem);
        }
    }
    for (var u = 0; u < pending.length; u++) {
        var unresolved = pending[u];
        if (unresolved.type === 'CompoundPathItem') {
            if (!(states[unresolved.key] & 2)) report(unresolved.item, unresolved.key);
        } else if (unresolved.expected < 0 || unresolved.count < unresolved.expected) {
            report(unresolved.item, unresolved.key);
        }
    }
    return true;
}


var gPathTaskPlans = [];
function createSelectionWorkList() {
    // 一件ごとの記録オブジェクトを保持せず、各情報を同じ添字で対応付ける。
    return { targets: [], typeNames: [], owners: [], tasks: [], attempts: [], skipped: [], opacityStates: [] };
}

function loadSelectionWorkEntry(workList, index, entry) {
    entry = entry || createSelectionArtItemRecord(null, '', null);
    entry.target = workList.targets[index];
    entry.typeName = workList.typeNames[index];
    entry.owner = workList.owners[index];
    entry.tasks = workList.tasks[index];
    entry.attempts = workList.attempts[index];
    entry.skipped = !!workList.skipped[index];
    entry.autoBlackOverprintOpacityState = workList.opacityStates[index];
    entry.workList = workList;
    entry.workIndex = index;
    return entry;
}

function createSelectionArtItemRecord(target, typeName, owner) {
    return {
        target: target,
        typeName: typeName,
        owner: owner || target
    };
}

function makeSelectionArtItemEntry(target, typeName, owner, heartbeat) {
    return populateSelectionArtItemEntry(createSelectionArtItemRecord(target, typeName, owner), heartbeat);
}

function populateSelectionArtItemEntry(entry, heartbeat) {
    var target = entry.target;
    var typeName = entry.typeName;
    entry.attempts = 0;
    entry.skipped = false;
    if (typeName === 'TextFrame') {
        entry.tasks = [];
        addTextColorTasks(entry, target, heartbeat);
        for (var i = 0; i < entry.tasks.length; i++) entry.attempts += entry.tasks[i].steps || 1;
        return entry;
    }
    var plan = readPathTaskPlan(target);
    entry.tasks = plan.tasks;
    entry.attempts = plan.attempts;
    return entry;
}

function readPathTaskPlan(target) {
    var fillState;
    var strokeState;
    try { fillState = target.filled ? 1 : 0; } catch (fillError) { fillState = 2; }
    try { strokeState = target.stroked ? 1 : 0; } catch (strokeError) { strokeState = 2; }
    // オフ・オン・取得失敗の組み合わせは最大9種類。対象や色を含まない定義だけを共有する。
    // 実際の色・エラー・変換結果はprepareSelectionTasks以降でオブジェクトごとに保持する。
    var key = fillState * 3 + strokeState;
    var plan = gPathTaskPlans[key];
    if (!plan) {
        var tasks = [];
        if (fillState === 1) tasks.push({ kind: 'colorProperty', propName: 'fillColor', allowGradient: true, steps: 1 });
        else if (fillState === 2) tasks.push({ kind: 'scanFailure', reason: 'fillStateReadFailed', steps: 1 });
        if (strokeState === 1) tasks.push({ kind: 'colorProperty', propName: 'strokeColor', allowGradient: true, steps: 1 });
        else if (strokeState === 2) tasks.push({ kind: 'scanFailure', reason: 'strokeStateReadFailed', steps: 1 });
        plan = { tasks: tasks, attempts: tasks.length };
        gPathTaskPlans[key] = plan;
    }
    return plan;
}

function readTextTaskAttributes(entry, task) {
    var range = makeTextSubRange(entry.target, task.start, task.end);
    if (!range) return null;
    try {
        return range.characterAttributes;
    } catch (e) {
        if (isUserCancelledError(e)) throw e;
        return null;
    }
}

function prepareSelectionTask(entry, task) {
    var prepared = { target: entry.target, paints: [], steps: task.steps || 1 };
    if (task.kind === 'scanFailure') {
        prepared.reason = task.reason;
    } else if (task.kind === 'colorProperty') {
        prepared.paints.push({ propName: task.propName, allowGradient: task.allowGradient,
            source: readColorProperty(entry.target, task.propName) });
    } else if (task.kind === 'textRun') {
        var attrs = readTextTaskAttributes(entry, task);
        if (!attrs) {
            prepared.reason = 'textAttributesReadFailed';
        } else {
            prepared.paints.push({ propName: 'fillColor', allowGradient: false, source: readColorProperty(attrs, 'fillColor') });
            prepared.paints.push({ propName: 'strokeColor', allowGradient: false, source: readColorProperty(attrs, 'strokeColor') });
        }
    }
    return prepared;
}

function prepareSelectionTasks(entry) {
    var prepared = [];
    for (var i = 0; i < entry.tasks.length; i++) {
        checkpointProgress();
        prepared.push(prepareSelectionTask(entry, entry.tasks[i]));
    }
    return prepared;
}

function hasPreparedReadFailure(prepared) {
    for (var i = 0; i < prepared.length; i++) {
        if (prepared[i].reason) return true;
        var paints = prepared[i].paints;
        for (var p = 0; p < paints.length; p++) {
            if (paints[p].source.reason) return true;
        }
    }
    return false;
}

function prepareCompoundPathTasks(entry, prepared) {
    if (!hasPreparedReadFailure(prepared)) return prepared;
    var paths;
    var count;
    try {
        if (!entry.owner || entry.owner.typename !== 'CompoundPathItem') return prepared;
        paths = entry.owner.pathItems;
        count = paths.length;
    } catch (e) {
        if (isUserCancelledError(e)) throw e;
        return prepared;
    }
    for (var i = 0; i < count; i++) {
        checkpointProgress();
        var candidate;
        try {
            candidate = paths[i];
            if (!candidate || candidate === entry.target || candidate.typename !== 'PathItem') continue;
        } catch (e2) {
            if (isUserCancelledError(e2)) throw e2;
            continue;
        }
        var alternative = makeSelectionArtItemEntry(candidate, 'PathItem', entry.owner);
        var alternativeTasks = prepareSelectionTasks(alternative);
        if (hasPreparedReadFailure(alternativeTasks)) continue;
        entry.target = candidate;
        entry.tasks = alternative.tasks;
        entry.attempts = alternative.attempts;
        if (entry.workList) {
            entry.workList.targets[entry.workIndex] = candidate;
            entry.workList.tasks[entry.workIndex] = alternative.tasks;
            entry.workList.attempts[entry.workIndex] = alternative.attempts;
        }
        return alternativeTasks;
    }
    return prepared;
}

function applySelectionTask(entry, task, prepared) {
    prepared = prepared || prepareSelectionTask(entry, task);
    if (task.kind === 'textRun' && !prepared.reason) {
        // 別の範囲を読む際にホストの範囲参照が変化しても、書き込み先を確定する。
        prepared.target = readTextTaskAttributes(entry, task);
        if (!prepared.target) {
            prepared.reason = 'textAttributesReadFailed';
            prepared.paints = [];
        }
    }
    var changed = 0;
    if (prepared.reason) countSkip(entry, prepared.reason);
    for (var i = 0; i < prepared.paints.length; i++) {
        var paint = prepared.paints[i];
        changed += processColorPropertyCore(prepared.target, paint.propName, paint.allowGradient, entry, paint.source, task);
    }
    stepProgress(prepared.steps);
    return changed;
}

function applySelectionArtItemEntry(entry) {
    if (!entry || !entry.target) return 0;
    // オブジェクト内の全色を取得してから適用する。文字範囲も元の属性で判定できる。
    var prepared = prepareSelectionTasks(entry);
    if (entry.typeName === 'PathItem') prepared = prepareCompoundPathTasks(entry, prepared);
    if (ignoredSwatchRules) {
        var decision = ignoredObjectDecision(prepared, ignoredSwatchRules);
        if (decision) {
            if (decision === 'ignore') ignoredSwatchRules.ignoredCount++;
            else countSkip(entry, decision);
            stepProgress(entry.attempts);
            return 0;
        }
    }
    var changed = 0;
    for (var i = 0, n = entry.tasks.length; i < n; i++) {
        changed += applySelectionTask(entry, entry.tasks[i], prepared[i]);
    }
    return changed;
}

// 選択を走査して全適用（Group/Compound含む） - 詳細集計
function applyToSelection(items) {
    var applied = 0;
    if (items && items.targets) {
        // 全件の記録を作り直さず、現在処理する一件分だけを入れ替えて使う。
        var entry = createSelectionArtItemRecord(null, '', null);
        for (var j = 0, count = items.targets.length; j < count; j++) {
            loadSelectionWorkEntry(items, j, entry);
            applied += applySelectionArtItemEntry(entry);
        }
        return { count: applied };
    }
    // 単体処理などで作成済みの記録配列を渡す場合も、同じ変換処理を使う。
    for (var i = 0, n = items ? items.length : 0; i < n; i++) {
        applied += applySelectionArtItemEntry(items[i]);
    }
    return {
        count: applied
    };
}

function confirmCMYKConversion(profiles) {
    var dialog = new Window("dialog", uiText("convertDocumentTitle"));
    dialog.alignChildren = "fill";
    dialog.margins = [24, 20, 24, 20];
    dialog.spacing = 16;
    var message = dialog.add("group");
    message.orientation = "column";
    message.alignChildren = "left";
    message.spacing = 6;
    message.add("statictext", undefined, uiText("rgbUnsupported"));
    message.add("statictext", undefined, uiText("convertDocumentQuestion"));
    var panel = dialog.add("panel", undefined, uiText("profileInfo"));
    panel.margins = [16, 18, 16, 14];
    panel.alignChildren = "left";
    panel.spacing = 10;
    function profileRow(label, name) {
        var row = panel.add("group");
        row.spacing = 14;
        row.add("statictext", undefined, uiText(label)).minimumSize.width = 162;
        row.add("statictext", undefined, name).minimumSize.width = 193;
    }
    profileRow("documentProfile", profiles.rgb);
    profileRow("destinationProfile", profiles.cmyk);
    var settings = IwashiKitGCRBridge.documentConversionSettings();
    if (settings) {
        var intentPanel = dialog.add("panel", undefined, uiText("renderingIntent"));
        intentPanel.margins = [16, 18, 16, 14];
        intentPanel.alignChildren = "left";
        intentPanel.spacing = 10;
        intentPanel.add("statictext", undefined, uiText(settings.intent));
        var bpc = uiText(settings.bpc ? "bpcOn" : "bpcOff");
        if (settings.intent === "intentAbsolute" ||
            (!settings.bpc && (settings.intent === "intentRelative" || settings.intent === "intentSaturation"))) {
            bpc += uiText("shadowWarning");
        }
        intentPanel.add("statictext", undefined, bpc);
    }
    var buttons = dialog.add("group");
    buttons.alignment = "right";
    dialog.cancelElement = buttons.add("button", undefined, uiText("cancel"), {name: "cancel"});
    dialog.defaultElement = buttons.add("button", undefined, uiText("convertAndProceed"), {name: "ok"});
    dialog.defaultElement.minimumSize.width = 156;
    return dialog.show() === 1;
}

function validateActiveDocument(host) {
    function stop(key) {
        alert(uiText(key));
        return null;
    }

    var failure = 'requireCMYK';
    try {
        if (app.documents.length === 0) return stop('requireCMYK');
        var doc = app.activeDocument;
        host.available = IwashiKitGCRBridge.isAvailable();
        var mode = doc.documentColorSpace;
        if (mode === DocumentColorSpace.CMYK) {
            if (!IwashiKitGCRBridge.hasInitialSelection(doc)) return stop('requireSelection');
            return doc;
        }
        if (!host.available || mode !== DocumentColorSpace.RGB) return stop('requireCMYK');

        failure = 'conversionProfileFailed';
        var profiles = IwashiKitGCRBridge.conversionProfiles();
        if (!profiles) return stop(failure);
        failure = 'conversionCheckFailed';
        if (!IwashiKitGCRBridge.hasInitialSelection(doc)) return stop('requireSelection');
        if (!confirmCMYKConversion(profiles) || app.activeDocument !== doc) return null;

        // Illustrator can report an error after changing the document. Never retry the command.
        failure = 'conversionUnverified';
        var commandFailed = false;
        try { app.executeMenuCommand("doc-color-cmyk"); }
        catch (commandError) { commandFailed = true; }
        if (app.activeDocument !== doc) return stop(failure);
        mode = doc.documentColorSpace;
        if (mode === DocumentColorSpace.RGB) return stop('conversionNotApplied');
        if (mode !== DocumentColorSpace.CMYK) return stop(failure);
        if (commandFailed) return stop('convertedStopped');

        failure = 'convertedSelectionFailed';
        IwashiKitGCRBridge.refreshSelectionState();
        if (!IwashiKitGCRBridge.hasInitialSelection(doc)) return stop('convertedNoSelection');
        return doc;
    } catch (e) {
        return stop(failure);
    }
}

function collectSelectionStats(showStatusWindow) {
    var planned = 0;
    var selectedObjectCount = 0;
    var pathCount = 0;
    var textCount = 0;
    var unsupportedObjectCount = 0;
    var items = createSelectionWorkList();
    var targets = items.targets;
    var typeNames = items.typeNames;
    var owners = items.owners;
    var taskLists = items.tasks;
    var attempts = items.attempts;
    var unsupportedItems = [];
    var unsupportedBreakdown = [];
    var cancelled = false;
    var statusWindow = showStatusWindow ? createStatusWindow(uiText('scanningSelection'), 220, uiText('scanCancelHelp')) : null;
    var scanHeartbeat = statusWindow ? function () {
        statusWindow.tick();
    } : null;
    try {
        var walked = walkSelectionArtItems(function (target, typeName, owner) {
            // 走査中は対象だけを保持し、属性取得と予定作成は走査完了後にまとめて行う。
            targets.push(target);
            typeNames.push(typeName);
            owners.push(owner || target);
            selectedObjectCount++;
            if (typeName === 'TextFrame') textCount++;
            else pathCount++;
        }, function (it) {
            unsupportedObjectCount++;
            unsupportedItems.push(it);
        }, scanHeartbeat);
        if (!walked) throw new Error(uiText('requireSelection'));

        // 取得済みの対象から予定だけを格納する。階層・対象・代表パスを再取得しない。
        var i;
        var n = targets.length;
        var plan;
        if (pathCount > 0) {
            taskLists.length = n;
            attempts.length = n;
            for (i = 0; i < n; i++) {
                if (typeNames[i] === 'TextFrame') continue;
                if (scanHeartbeat) scanHeartbeat();
                plan = readPathTaskPlan(targets[i]);
                taskLists[i] = plan.tasks;
                attempts[i] = plan.attempts;
                planned += plan.attempts;
            }
        }
        if (textCount > 0) {
            taskLists.length = n;
            attempts.length = n;
            var entry = createSelectionArtItemRecord(null, 'TextFrame', null);
            for (i = 0; i < n; i++) {
                if (typeNames[i] !== 'TextFrame') continue;
                if (scanHeartbeat) scanHeartbeat();
                entry.target = targets[i];
                populateSelectionArtItemEntry(entry, scanHeartbeat);
                taskLists[i] = entry.tasks;
                attempts[i] = entry.attempts;
                planned += entry.attempts;
            }
        }
        if (unsupportedItems.length > 0) {
            for (i = 0; i < unsupportedItems.length; i++) {
                if (scanHeartbeat) scanHeartbeat();
                addUnsupportedBreakdownEntry(unsupportedBreakdown, unsupportedItems[i]);
            }
        }
    } catch (e) {
        if (isUserCancelledError(e)) {
            cancelled = true;
        } else {
            throw e;
        }
    } finally {
        if (statusWindow) statusWindow.close();
    }
    return {
        cancelled: !!cancelled,
        planned: planned,
        selectedObjectCount: selectedObjectCount,
        unsupportedObjectCount: unsupportedObjectCount,
        unsupportedItems: unsupportedItems,
        unsupportedBreakdown: unsupportedBreakdown,
        items: items
    };
}

function collectFinalSkippedItems(stats) {
    var items = [];
    var seenKeys = {};
    var fallbackRefs = [];
    var unsupported = stats && stats.unsupportedItems ? stats.unsupportedItems : [];
    var entries = stats && stats.items ? stats.items : [];
    var i;

    for (i = 0; i < unsupported.length; i++) {
        addUniqueSelectableItem(items, unsupported[i], seenKeys, fallbackRefs);
    }
    if (entries.targets) {
        for (i = 0; i < entries.targets.length; i++) {
            if (entries.skipped[i]) addUniqueSelectableItem(items, entries.owners[i], seenKeys, fallbackRefs);
        }
        return items;
    }
    for (i = 0; i < entries.length; i++) {
        if (entries[i].skipped) {
            addUniqueSelectableItem(items, entries[i].owner, seenKeys, fallbackRefs);
        }
    }
    return items;
}

function formatPercent(numerator, denominator) {
    if (!denominator || denominator <= 0) return "0%";
    return round2((numerator / denominator) * 100) + "%";
}

function metricSeparator() {
    return currentLocaleCode() === "ja" ? "：" : ": ";
}

function formatMetricText(labelKey, value) {
    return uiText(labelKey) + metricSeparator() + value;
}

function formatNumberWithUnit(value, unitKey) {
    var unit = uiText(unitKey);
    return currentLocaleCode() === "ja" ? String(value) + unit : String(value) + " " + unit;
}

function formatCompletionSeconds(totalSec) {
    return round2(totalSec) + " " + uiText('secondsUnit');
}

function estimateTextContentWidth(text) {
    var s = String(text);
    var width = 0;
    for (var i = 0, n = s.length; i < n; i++) {
        var ch = s.charAt(i);
        if (s.charCodeAt(i) > 255) {
            width += 15;
        } else if (ch === " " || ch === "." || ch === "," || ch === ":" || ch === "%" || ch === "i" || ch === "l" || ch === "I") {
            width += 6;
        } else {
            width += 9;
        }
    }
    return width;
}

function estimateStaticTextWidth(text) {
    return estimateTextContentWidth(text) + COMPLETION_TEXT_PADDING_WIDTH;
}

function maxMetricTextWidth(items, minWidth) {
    var width = minWidth;
    for (var i = 0, n = items.length; i < n; i++) {
        width = Math.max(width, estimateStaticTextWidth(items[i]));
    }
    return width;
}

function completionMetricWidths(info, changedKey, changedValue) {
    var processingTime = formatMetricText('processingTime', info.processingTime);
    var left = [formatMetricText('selectedObjects', info.selectedObjectCount)];
    var right = [formatMetricText(changedKey, changedValue)];
    if (info.usedIwashiKit) {
        left.push(processingTime);
    } else {
        left.push(formatMetricText('cacheHitRate', info.cacheHitRate));
        right.push(processingTime);
    }
    return {
        left: maxMetricTextWidth(left, COMPLETION_METRIC_LEFT_MIN_WIDTH),
        right: maxMetricTextWidth(right, COMPLETION_METRIC_RIGHT_MIN_WIDTH)
    };
}

function splitLines(text) {
    if (!text) return [];
    return String(text).split(/\r\n|\r|\n/);
}

function maxTextWidthFromLines(lines, minWidth) {
    var width = minWidth || 0;
    for (var i = 0, n = lines ? lines.length : 0; i < n; i++) {
        width = Math.max(width, estimateStaticTextWidth(lines[i]));
    }
    return width;
}

function estimatedWrappedLineCount(text, width) {
    var lines = splitLines(text);
    if (lines.length === 0) return 1;
    var contentWidth = Math.max(1, width - COMPLETION_TEXT_PADDING_WIDTH);
    var count = 0;
    for (var i = 0, n = lines.length; i < n; i++) {
        count += Math.max(1, Math.ceil(estimateTextContentWidth(lines[i]) / contentWidth));
    }
    return count;
}

function skippedBreakdownLines(details) {
    var lines = [];
    if (!details || details.length === 0) return lines;
    for (var i = 0, n = details.length; i < n; i++) {
        lines.push(details[i].label + metricSeparator() + formatNumberWithUnit(details[i].count, 'skippedCountUnit'));
    }
    return lines;
}

function completionSkippedPanelWidth(skippedTitle, breakdownLines) {
    return Math.max(
        COMPLETION_SKIPPED_PANEL_MIN_WIDTH,
        estimateStaticTextWidth(skippedTitle),
        maxTextWidthFromLines(breakdownLines, 0)
    );
}

function addHorizontalRule(parent, width) {
    var ruleGroup = parent.add('group');
    ruleGroup.orientation = 'row';
    ruleGroup.alignment = 'fill';
    ruleGroup.alignChildren = ['fill', 'center'];
    ruleGroup.preferredSize.width = width;
    ruleGroup.margins = [0, 2, 0, 2];
    var rule = ruleGroup.add('panel', undefined, undefined);
    rule.alignment = ['fill', 'center'];
    rule.preferredSize.height = 1;
    return rule;
}

function addBoldMultilineText(parent, text, width) {
    var st = parent.add('statictext', undefined, text, { multiline: true });
    st.alignment = ['fill', 'center'];
    st.justify = 'left';
    st.preferredSize.width = width;
    st.preferredSize.height = Math.max(18, estimatedWrappedLineCount(text, width) * COMPLETION_TEXT_LINE_HEIGHT + COMPLETION_TEXT_HEIGHT_PADDING);
    setControlBold(st);
    return st;
}

function addCompletionMetricCell(parent, labelKey, value, width, helpTip) {
    var cell = parent.add('statictext', undefined, formatMetricText(labelKey, value));
    cell.alignment = ['left', 'center'];
    cell.justify = 'left';
    cell.preferredSize.width = width;
    if (helpTip) cell.helpTip = helpTip;
    return cell;
}

function addCompletionMetricRow(parent, leftKey, leftValue, rightKey, rightValue, widths, rightHelpTip) {
    var row = parent.add('group');
    row.orientation = 'row';
    row.alignment = 'left';
    row.alignChildren = ['left', 'center'];
    row.spacing = 18;
    row.margins = 0;
    addCompletionMetricCell(row, leftKey, leftValue, widths.left);
    addCompletionMetricCell(row, rightKey, rightValue, widths.right, rightHelpTip);
    return row;
}

function addCompletionPanel(parent, width) {
    var panel = parent.add('panel', undefined, '');
    panel.alignment = 'fill';
    panel.orientation = 'column';
    panel.alignChildren = ['left', 'center'];
    panel.preferredSize.width = width;
    panel.margins = [10, 10, 10, 10];
    panel.spacing = 6;
    return panel;
}

function showCompletionDialog(info) {
    var dlg = new Window('dialog', uiText('completionTitle'));
    dlg.orientation = 'column';
    dlg.alignChildren = 'fill';
    dlg.margins = [18, 16, 18, 14];
    dlg.spacing = 12;

    var metricsGroup = dlg.add('group');
    metricsGroup.orientation = 'column';
    metricsGroup.alignment = 'left';
    metricsGroup.alignChildren = ['left', 'center'];
    metricsGroup.spacing = 4;
    metricsGroup.margins = 0;
    var changedKey = info.usedIwashiKit ? 'changedObjects' : 'updatedColors';
    var changedValue = info.usedIwashiKit ? info.changedObjectCount : info.updatedColors;
    var metricWidths = completionMetricWidths(info, changedKey, changedValue);
    addCompletionMetricRow(metricsGroup, 'selectedObjects', info.selectedObjectCount, changedKey, changedValue, metricWidths);
    if (info.usedIwashiKit) {
        addCompletionMetricCell(metricsGroup, 'processingTime', info.processingTime, metricWidths.left, info.processingTimeHelp);
    } else {
        addCompletionMetricRow(metricsGroup, 'cacheHitRate', info.cacheHitRate, 'processingTime', info.processingTime, metricWidths, info.processingTimeHelp);
    }

    if (info.ignoredCount > 0) {
        metricsGroup.add('statictext', undefined, formatMetricText('ignoredObjects', formatNumberWithUnit(info.ignoredCount, 'selectedObjectsUnit')));
    }

    if (info.swatchRenameSkippedCount > 0) {
        var renameSkipped = metricsGroup.add('statictext', undefined, formatMetricText('swatchRenameSkipped', info.swatchRenameSkippedCount));
        renameSkipped.helpTip = uiText('swatchRenameSkippedHelp');
    }

    if (info.ignoredSwatches && info.ignoredSwatches.length > 0) {
        var ignoredPanelWidth = metricWidths.left + metricWidths.right + 18;
        var ignoredPanel = addCompletionPanel(dlg, ignoredPanelWidth);
        var ignoredTitle = ignoredPanel.add('statictext', undefined, uiText('ignoredSwatchesResult'));
        setControlBold(ignoredTitle);
        var ignoredListHeight = Math.min(6, info.ignoredSwatches.length) * 22 + 8;
        createSwatchList(ignoredPanel, info.ignoredSwatches, ignoredPanelWidth - 20, ignoredListHeight, false, false);
    }

    if (info.skippedCount > 0) {
        var skippedTitle = formatMetricText('skippedCount', formatNumberWithUnit(info.skippedCount, 'skippedCountUnit'));
        var breakdownLines = skippedBreakdownLines(info.skippedDetails);
        var skippedPanelWidth = completionSkippedPanelWidth(skippedTitle, breakdownLines);
        var skippedContentWidth = skippedPanelWidth - 20;
        var skippedPanel = addCompletionPanel(dlg, skippedPanelWidth);

        var skippedTitleText = skippedPanel.add('statictext', undefined, skippedTitle);
        skippedTitleText.alignment = ['fill', 'center'];
        skippedTitleText.justify = 'left';
        skippedTitleText.preferredSize.width = skippedContentWidth;
        setControlBold(skippedTitleText);

        if (info.skippedMessage) {
            addBoldMultilineText(skippedPanel, info.skippedMessage, skippedContentWidth);
        }
        if (breakdownLines.length > 0) {
            addHorizontalRule(skippedPanel, skippedContentWidth);
            addBoldMultilineText(skippedPanel, breakdownLines.join("\n"), skippedContentWidth);
        } else {
            skippedPanel.add('statictext', undefined, '');
        }
    }

    if (info.showAutoBlackOverprintNotice) {
        var noticePanelWidth = Math.max(metricWidths.left + metricWidths.right + 18, skippedPanelWidth || 0);
        var noticePanel = addCompletionPanel(dlg, noticePanelWidth);
        addBoldMultilineText(noticePanel, uiText('autoBlackOverprintNotice'), noticePanelWidth - 20);
    }

    var btnGroup = dlg.add('group');
    btnGroup.alignment = 'right';
    btnGroup.add('button', undefined, 'OK', { name: 'ok' });
    dlg.show();
}

function cleanupAfterRun() {
    if (gProgress) {
        gProgress.close();
        gProgress = null;
    }
    removeUnusedColorResources();
    try {
        resultCache = {};
        labConvCache = {};
        kOnlyIntegerLabCache = new Array(101);
        labConvCacheCount = 0;
        processedSpotMap = {};
        processedGradientMap = {};
        spotReferenceKeys = [];
        gradientReferenceKeys = [];
        ignoredSwatchRules = null;
        swatchPreviewCRCTable = null;
        pendingSpotRenames = [];
        spotRenameSkippedCount = 0;
        colorDocument = null;
        opacityStateCache = {};
        opacityReferenceKeys = [];
        autoBlackOverprintState = createAutoBlackOverprintState();
        cacheHitCount = 0;
        resultCacheLookupCount = 0;
        gSkipBreakdown = [];
        gPathTaskPlans = [];
        CMY_K_BALANCE_ENABLED = DEFAULT_CMY_K_BALANCE_ENABLED;
        CMY_K_BALANCE_VALUE = DEFAULT_CMY_K_BALANCE_VALUE;
        K_BOOST_ENABLED = DEFAULT_K_BOOST_ENABLED;
        LIGHT_COLOR_PROTECT_ENABLED = DEFAULT_LIGHT_COLOR_PROTECT_ENABLED;
        AVOID_AUTO_BLACK_OVERPRINT_ENABLED = DEFAULT_AVOID_AUTO_BLACK_OVERPRINT_ENABLED;
        SATURATION_BOOST_ENABLED = DEFAULT_SATURATION_BOOST_ENABLED;
        SATURATION_BOOST_PCT = DEFAULT_SATURATION_BOOST_PCT;
        $.gc();
    } catch (e) { }
    try {
        app.redraw();
    } catch (e) { }
}


// Some pre-1.0 test builds also report GCR 3.2. Check the plug-in version first.
var IwashiKitGCRBridge = (function () {
    function pluginError(code, message) {
        var error = new Error(message);
        error.code = code;
        return error;
    }

    function request(selector, input) {
        var response;
        try {
            response = app.sendScriptMessage("IwashiKit", selector, input);
        } catch (error) {
            throw pluginError("messageFailed", String(error));
        }
        if (typeof response === "string" && response.indexOf("error:") === 0) {
            var parts = response.split(":");
            var failure = pluginError(parts[1], response);
            failure.detail = parts[2] || "";
            throw failure;
        }
        if (typeof response !== "string" || response.indexOf("schemaVersion\t1\n") !== 0) {
            throw pluginError("invalidResponse", "Invalid IwashiKit GCR response");
        }
        return response.split("\n");
    }

    var canDefer, canProcessInks, canStage, canGuard, managedUI, initialSelection;
    var keepSelection = false, previousOptions, curveSupport;
    function supportsKeepSelection() { return supportsDeferral() && keepSelection && curveSupport; }
    function previousOptionsState() { return previousOptions; }
    function loadDialog() { return request("getGCRDialog", "")[1]; }
    function saveDialog(value) {
        if (request("saveGCRDialog", value)[1] !== "status\tok") throw pluginError("invalidResponse", "Settings");
        previousOptions = true;
    }
    function finishSelection(token, skipped) {
        if (skipped) token = "skipped\t" + token;
        if (request("finishGCRSelection", token)[1] !== "status\tok") throw pluginError("invalidResponse", "Selection");
    }
    function capabilitiesV5() {
        var rows = request("getGCRCapabilitiesV5", "");
        canDefer = rows[3] === "interactiveExpansion\t1";
        canProcessInks = canDefer && rows[4] === "processInks\t1";
        canStage = canProcessInks && rows[5] === "appearanceRetry\t1";
        canGuard = canStage && rows[6] === "selectionGuard\t1";
        managedUI = canGuard && rows[7] === "managedUI\t1\t8";
        initialSelection = undefined;
        keepSelection = false;
        previousOptions = undefined;
        curveSupport = false;
        for (var i = 8; managedUI && i < rows.length; ++i) {
            if (rows[i] === "saturationCurve\t1") curveSupport = true;
            if (rows[i] === "keepSelection\t1") keepSelection = true;
            if (rows[i] === "previousOptions\t0") previousOptions = false;
            if (rows[i] === "previousOptions\t1") previousOptions = true;
        }
        if (managedUI && rows[8] === "selectionState\t1") initialSelection = true;
        else if (managedUI && rows[8] === "selectionState\t0") initialSelection = false;
        return rows;
    }

    function documentConversionSettings() {
        // Earlier plug-ins only provide the two profile names.
        var rows;
        try { rows = request("getDocumentConversionSettings", ""); }
        catch (error) { return null; }
        var intent = /^renderingIntent\t(perceptual|relative|saturation|absolute)$/.exec(rows[1]);
        var bpc = /^blackPointCompensation\t([01])$/.exec(rows[2]);
        if (!intent || !bpc) return null;
        var labels = {perceptual: "intentPerceptual", relative: "intentRelative",
            saturation: "intentSaturation", absolute: "intentAbsolute"};
        return {intent: labels[intent[1]], bpc: bpc[1] === "1"};
    }

    function conversionProfiles() {
        // A numeric RGB sample returns both ICC names without editing artwork.
        var rows = request("convertGCRColors", "1\t0\nRGB 128 128 128");
        var cmyk = /^cmykProfile\tworking\t([^\t]+)$/.exec(rows[1]);
        var rgb = /^rgbProfile\t(document|working)\t([^\t]+)$/.exec(rows[2]);
        if (!cmyk || !rgb || !/\S/.test(cmyk[1]) || !/\S/.test(rgb[2]) ||
            cmyk[1] === "unknown" || rgb[2] === "unknown") return null;
        var source = rgb[2];
        if (rgb[1] === "working") source += uiText("workingProfileSuffix");
        return {rgb: source, cmyk: cmyk[1]};
    }

    function hasInitialSelection(doc) {
        if (initialSelection !== undefined) return initialSelection;
        var selection = doc.selection;
        return !!(selection && selection.length);
    }

    function supportsInkConversion() {
        return supportsDeferral() && canProcessInks;
    }

    function supportsDeferral() {
        if (canDefer === undefined) {
            try { capabilitiesV5(); } catch (error) { return false; }
        }
        return canDefer;
    }

    function isAvailable() {
        try {
            var info = request("getPluginInfo", "");
            // The release version is major.minor.patch. Require at least 1.0.0.
            if (!/^pluginVersion\t[1-9]\d*\.\d+\.\d+$/.test(info[1])) return false;
            var capabilities = capabilitiesV5();
            return capabilities[1] === "algorithmVersion\t3.2" &&
                   capabilities[2] === "settingsVersion\t5";
        } catch (error) {
            return false;
        }
    }

    function supportsOutputOptions() {
        if (managedUI) return true;
        try {
            return request("getGCRCapabilitiesV6", "")[2] === "settingsVersion\t6";
        } catch (error) {
            return false;
        }
    }

    function supportsBoostSettings() {
        if (managedUI) return true;
        try {
            return request("getGCRCapabilitiesV8", "")[2] === "settingsVersion\t8";
        } catch (error) {
            return false;
        }
    }

    // Selection V8 / numeric V5. Empty positions inherit native defaults.
    function boostField(settings) {
        function invalid() { throw pluginError("invalidGCRSettings", "Invalid K boost settings"); }
        function check(obj, names) {
            if (!obj || typeof obj !== "object" || obj instanceof Array) invalid();
            for (var name in obj) {
                if (!Object.prototype.hasOwnProperty.call(obj, name)) continue;
                var j = 0;
                while (j < names.length && names[j] !== name) ++j;
                if (j === names.length) invalid();
            }
        }
        var fields = [];
        function group(obj, names) {
            if (obj === undefined) obj = {};
            check(obj, names);
            for (var i = 0; i < names.length; ++i) {
                var value = obj[names[i]];
                if (value === undefined) fields.push("");
                else if (typeof value === "number" && isFinite(value)) fields.push(value);
                else invalid();
            }
        }
        check(settings, ["grayTone", "darkColor", "rgbBlack"]);
        group(settings.grayTone, ["startL", "minChroma", "blackChroma"]);
        group(settings.darkColor, ["startK", "maxChroma", "curveStrength", "curveExponent"]);
        group(settings.rgbBlack, ["lightnessTolerance", "startChroma", "blackChroma", "maxChroma"]);
        return fields.join(",");
    }

    function supportsRGBBlack() {
        if (managedUI) return true;
        try {
            return request("getGCRCapabilitiesV7", "")[2] === "settingsVersion\t7";
        } catch (error) {
            return false;
        }
    }

    function readCount(value) {
        var count = Number(value);
        if (!/^\d+$/.test(value) || !isFinite(count)) {
            throw pluginError("invalidResponse", "Invalid IwashiKit GCR count");
        }
        return count;
    }

    function listIgnoredSwatches(directAPI) {
        var rows = request(!directAPI && supportsInkConversion() ? "listGCRProcessSwatches" : "listGCRSwatches", "");
        var version = rows[1].split("\t");
        if (version[0] !== "catalogVersion" || !/^[1-9]\d*$/.test(version[1])) {
            throw pluginError("invalidResponse", "Invalid IwashiKit swatch catalog");
        }
        var catalog = { entries: [], failures: 0, failed: false };
        for (var i = 2; i < rows.length; i++) {
            if (!rows[i]) continue;
            var row = rows[i].split("\t");
            if (row[0] === "failures") {
                catalog.failures = readCount(row[1]);
            } else if (row[0] === "swatch") {
                if (row.length !== 5 || !/^[1-9]\d*$/.test(row[1]) ||
                    !/^(global|spot|gradient|registration)$/.test(row[2])) {
                    throw pluginError("invalidResponse", "Invalid IwashiKit swatch entry");
                }
                catalog.entries.push({
                    key: version[1] + ":" + row[1],
                    kind: row[2],
                    name: decodeURIComponent(row[3]),
                    previewHex: row[4],
                    ignored: false
                });
            }
        }
        // Keep SDK catalog keys stable when moving Registration ahead of other swatches.
        for (var j = 1; j < catalog.entries.length; ++j) {
            if (catalog.entries[j].kind === "registration") {
                catalog.entries.unshift(catalog.entries.splice(j, 1)[0]);
                break;
            }
        }
        return catalog;
    }

    function readExpansion(rows) {
        var header = (rows[1] || '').split('\t');
        if (header.length !== 2 || header[0] !== 'expandable')
            throw pluginError('invalidResponse', 'Missing expansion count');
        var count = readCount(header[1]), targets = [], ids = {};
        for (var i = 2; i < rows.length; i++) {
            if (!rows[i] || /^processingUs\t\d+$/.test(rows[i])) continue;
            var row = rows[i].split('\t');
            if (row.length !== 3 || row[0] !== 'target' || !/^[0-9a-fA-F-]+$/.test(row[1]) ||
                ids['#' + row[1]] || !/^\d+:(?:[BSFPTG][a-f0-9]*;)+$/.test(row[2]))
                throw pluginError('invalidResponse', 'Invalid expansion target');
            ids['#' + row[1]] = true;
            targets.push({ id: row[1], state: row[2] });
        }
        if (count !== targets.length) throw pluginError('invalidResponse', 'Incomplete expansion targets');
        return targets;
    }

    function inspectExpansion(options, locale) {
        return selectionRequest(options, locale, true);
    }

    function apply(options, locale) {
        return selectionRequest(options, locale, false);
    }

    function captureSelection() {
        if (!supportsDeferral() || !canGuard) return "";
        var rows = request("captureGCRSelection", "");
        var token = /^selectionToken\t([0-9a-fA-F-]+)$/.exec(rows[1]);
        if (!token) throw pluginError("retrySelectionChanged", "Selection unavailable");
        return token[1];
    }

    function applyInteractive(options, locale, reportOnly, token, fromDialog, swatchesByID) {
        return selectionRequest(options, locale, false, supportsDeferral() ? reportOnly : null, token, fromDialog, swatchesByID);
    }

    function selectionRequest(options, locale, inspect, reportOnly, token, fromDialog, swatchesByID) {
        var ignored = options.ignoredSwatches || [];
        var version = "0";
        var ids = [];
        var byID = swatchesByID || {};
        var i;
        for (i = 0; i < ignored.length; i++) {
            var key = /^([1-9]\d*):([1-9]\d*)$/.exec(ignored[i].key);
            if (!key || (i > 0 && version !== key[1])) {
                throw pluginError("invalidGCRSettings", "Invalid IwashiKit swatch selection");
            }
            version = key[1];
            ids.push(key[2]);
            byID[key[2]] = ignored[i];
        }
        var low = options.fitLow === undefined ? 0 : options.fitLow;
        var high = options.fitHigh === undefined ? 0 : options.fitHigh;
        var skipWhite = options.skipWhite === undefined ? false : options.skipWhite;
        if (typeof low !== "number" || !(low >= 0 && low <= 5 && low === Math.floor(low)) ||
            typeof high !== "number" || !(high === 0 || (high >= 95 && high <= 99 && high === Math.floor(high))) ||
            typeof skipWhite !== "boolean") throw pluginError("invalidGCRSettings", "Invalid output settings");
        var rgbBlack = options.rgbBlack === undefined ? false : options.rgbBlack;
        if (typeof rgbBlack !== "boolean") throw pluginError("invalidGCRSettings", "Invalid RGB black option");
        var custom = options.kBoostSettings !== undefined;
        var extended = low || high || skipWhite || rgbBlack || custom;
        var fields = [
            custom ? "8" : (rgbBlack ? "7" : (extended ? "6" : "5")),
            options.enableSaturationBoost ? options.saturationBoostPct : 0,
            options.grayBoost ? 1 : 0,
            options.darkBoost ? 1 : 0,
            options.skipGradients ? 1 : 0,
            options.avoidAutoBlackOverprint ? 1 : 0,
            options.selectSkippedObjects ? 1 : 0,
            locale === "ja" ? "ja" : "en",
            version,
            options.step === undefined ? 0 : options.step
        ];
        if (extended) fields.push(low, high, skipWhite ? 1 : 0);
        if (rgbBlack || custom) fields.push(rgbBlack ? 1 : 0);
        if (custom) fields.push(boostField(options.kBoostSettings));
        fields.push(ids.join(","));
        var input = fields.join("\t");

        var prefix = (inspect || reportOnly) && supportsInkConversion() ? "inks\t" : "";
        if (fromDialog && options.enableSaturationBoost && options.reduceLowChroma) {
            if (!curveSupport || !managedUI || !token) throw pluginError("invalidGCRSettings", "Unsupported saturation curve");
            prefix += "soft\t";
        }
        if (canStage && reportOnly && !reportOnly.length && !inspect) prefix = "staged\t" + prefix;
        if (token) prefix = "checked\t" + token + "\t" + prefix;
        var managed = !!(fromDialog && managedUI && token && reportOnly && !reportOnly.length);
        if (managed) prefix = "managed\t" + prefix;
        if (fromDialog && options.keepSelection) {
            if (!managed || !keepSelection) throw pluginError("invalidGCRSettings", "Selection retention unavailable");
            prefix = "keep\t" + prefix;
        }
        if (inspect) return readExpansion(request("inspectGCRExpansion", prefix + input));
        var rows = reportOnly ? request("applyGCRInteractive", prefix + reportOnly.join(",") + "\t" + input)
                              : request("applyGCRSelection", input);
        var result = readReport(rows, byID);
        result.managed = managed;
        return result;
    }

    function retryInteractive(token, options, swatchesByID) {
        // Dialog retries keep the original lookup. Standalone callers may omit it.
        if (!swatchesByID) {
            swatchesByID = {};
            var ignored = options.ignoredSwatches || [];
            for (var i = 0; i < ignored.length; i++)
                swatchesByID[ignored[i].key.split(":")[1]] = ignored[i];
        }
        return readReport(request("retryGCRInteractive", token), swatchesByID);
    }

    function readReport(rows, byID) {
        var i;
        var result = { blendModes: {}, issues: [], skipDetails: [], unsupportedTypes: [], paintDetails: [], ignoredSwatches: [], documentRedrawn: false };
        var expansion = { details: [] }, invalidExpansion = false, expansionKeys = {};
        var kOnlyCount, heldIDs = {};
        var counts = ["selectedObjects", "changedObjects", "ignoredObjects", "skippedObjects",
            "selectedSkippedObjects", "overprintAdjustedPaints", "processingUs"];
        var found = {};
        if (rows[1] !== "status\tok") {
            throw pluginError("invalidResponse", "Invalid IwashiKit GCR status");
        }
        for (i = 2; i < rows.length; i++) {
            if (!rows[i]) continue;
            var row = rows[i].split("\t");
            var name = row[0];
            if (name.indexOf("issue.") === 0) {
                result.issues.push({ key: name.substring(6), count: readCount(row[1]) });
            } else if (name.indexOf("skip.") === 0) {
                result.skipDetails.push({ key: name.substring(5), count: readCount(row[1]) });
            } else if (name.indexOf("unsupported.") === 0) {
                result.unsupportedTypes.push({ key: name.substring("unsupported.".length), count: readCount(row[1]) });
            } else if (name.indexOf("paint.") === 0) {
                result.paintDetails.push({ key: name.substring(6), count: readCount(row[1]) });
            } else if (name.indexOf("expansion.") === 0) {
                // Optional report rows must never turn a completed conversion into an apply error.
                var field = name.substring(10), amount = Number(row[1]);
                if (row.length !== 2 || !/^\d+$/.test(row[1]) || !isFinite(amount) || expansionKeys[name]) {
                    invalidExpansion = true;
                } else if (field === "affected" || field === "incomplete") {
                    expansion[field] = amount;
                } else if (/^(art|blend|symbol)\.(fill|stroke|mesh|gradient|global|spot|registration)$/.test(field) && amount) {
                    expansion.details.push({ key: field, count: amount });
                } else {
                    invalidExpansion = true;
                }
                expansionKeys[name] = true;
            } else if (name === "retryStop" && /^(limit|unchanged|exhausted)$/.test(row[1])) {
                result.retryStop = row[1];
            } else if (name === "heldItem" && row.length === 7 && /^[0-9a-f-]+$/i.test(row[1]) &&
                       /^(overflow|noGlyph|textUnknown|smallParent|boundsUnknown|livePattern)$/.test(row[2])) {
                // Diagnostic labels are optional. Never repeat a write on a malformed label.
                var item = {id:row[1], reason:row[2], layer:"", name:""};
                try {
                    item.layer = decodeURIComponent(row[3]).replace(/[\x00-\x1f\x7f\u2028\u2029]/g, " ");
                    item.name = decodeURIComponent(row[4]).replace(/[\x00-\x1f\x7f\u2028\u2029]/g, " ");
                } catch (badLabel) {}
                item.path = /^\d+(\/\d+)*$/.test(row[5]) ? row[5] : "";
                item.repeat = row[6] === "repeat";
                item.grouped = item.repeat || row[6] === "group";
                if (!result.heldItems) { result.heldItems = []; result.heldCount = 0; }
                if (!heldIDs["#" + item.id]) {
                    heldIDs["#" + item.id] = true;
                    result.heldCount++;
                }
                result.heldItems.push(item);
            } else if (name === "textExpansionGuard") {
                result.textExpansionGuard = row.length === 2 && row[1] === "1";
            } else if (name.indexOf("manual.") === 0) {
                // Optional metadata must never cause a completed retry to be repeated.
                var detail = name.substring(7), data = result.manual || (result.manual = {});
                if (row.length !== 2 || data[detail] !== undefined) data.invalid = true;
                else if (detail === "name" && /^(%[0-9a-f]{2}){1,1024}$/i.test(row[1])) {
                    try { data.name = decodeURIComponent(row[1]).replace(/[\x00-\x1f\x7f\u2028\u2029]/g, " "); }
                    catch (badName) { data.invalid = true; }
                } else if (/^(bounds|protected|unknown|partial|fill|stroke|mesh|gradient|global|spot|registration|path|compound|text|symbol|blend|plugin|other|patternFill|patternStroke|imageFill|imageStroke|patterns)$/.test(detail) &&
                           /^[1-9]\d{0,9}$/.test(row[1])) data[detail] = Number(row[1]);
                else data.invalid = true;
            } else if (name === "appearanceCount" || name === "manualCount" || name === "priorSkipped" || name === "heldGroups") {
                result[name] = readCount(row[1]);
            } else if (name === "confirmToken" && /^[0-9a-fA-F-]+$/.test(row[1])) {
                result.confirmToken = row[1];
            } else if (name === "retryToken" && row[1]) {
                result.retryToken = row[1];
            } else if (name === "expansionBatch") {
                if (!result.expansionBatches) result.expansionBatches = [];
                result.expansionBatches.push({ count: readCount(row[1]), mask: readCount(row[2]) });
            } else if (name === "expansionProbe") {
                result.expansionProbe = row[1] === "1";
            } else if (name === "hasExpansionTargets") {
                result.hasExpansionTargets = row[1] === "1";
            } else if (/^blendMode\.([2-9]|1[0-5])$/.test(name)) {
                // Optional SDK mode summaries. Never reject an otherwise valid conversion.
                if (row.length === 2 && /^[1-9]\d{0,9}$/.test(row[1]) && Number(row[1]) <= 2147483647)
                    result.blendModes[name.substring(10)] = Number(row[1]);
            } else if (name === "kOnlyObjects") {
                // Optional on older AIPs. Never fail a completed conversion on a bad summary.
                kOnlyCount = kOnlyCount === undefined && row.length === 2 && /^\d+$/.test(row[1])
                    ? Number(row[1]) : -1;
            } else if (name === "processInkObjects" && /^\d+$/.test(row[1])) {
                result.processInkObjects = Number(row[1]);
            } else if (name === "ignoredSwatch") {
                if (/^[1-9]\d*$/.test(row[1]) && byID[row[1]]) result.ignoredSwatches.push(byID[row[1]]);
            } else if (name === "documentRedrawn") {
                result.documentRedrawn = row[1] === "1";
            } else {
                for (var index = 0; index < counts.length; index++) {
                    if (name === counts[index]) {
                        result[name] = readCount(row[1]);
                        found[name] = true;
                        break;
                    }
                }
            }
        }
        for (i = 0; i < counts.length; i++) {
            if (!found[counts[i]]) throw pluginError("invalidResponse", "Incomplete IwashiKit GCR report");
        }
        if (kOnlyCount >= 0 && kOnlyCount <= result.changedObjects) result.kOnlyObjects = kOnlyCount;
        var detailTotal = 0;
        for (i = 0; i < expansion.details.length; i++) {
            detailTotal += expansion.details[i].count;
            if (expansion.details[i].count > expansion.affected) invalidExpansion = true;
        }
        if (!invalidExpansion && expansion.affected <= result.skippedObjects &&
            expansion.incomplete <= result.skippedObjects && detailTotal >= expansion.affected) {
            result.expansion = expansion;
        }
        return result;
    }

    function confirmSelection(token) {
        var rows = request("confirmGCRSelection", token);
        var match = /^nextStep\t(expand|finish|redraw)$/.exec(rows[1]);
        if (!match) throw pluginError("invalidResponse", "Invalid selection decision");
        return match[1];
    }

    return { supportsKeepSelection: supportsKeepSelection, previousOptionsState: previousOptionsState,
        documentConversionSettings: documentConversionSettings,
        conversionProfiles: conversionProfiles, refreshSelectionState: capabilitiesV5,
        loadDialog: loadDialog, saveDialog: saveDialog, finishSelection: finishSelection,
        hasInitialSelection: hasInitialSelection, confirmSelection: confirmSelection, isAvailable: isAvailable, supportsOutputOptions: supportsOutputOptions, supportsRGBBlack: supportsRGBBlack, supportsBoostSettings: supportsBoostSettings, listIgnoredSwatches: listIgnoredSwatches, inspectExpansion: inspectExpansion, supportsDeferral: supportsDeferral, supportsInkConversion: supportsInkConversion, captureSelection: captureSelection, applyInteractive: applyInteractive, retryInteractive: retryInteractive, apply: apply };
}());

var iwashiKitOptions = (function () {
    var UI_TEXT = {
        optionsTitle: { ja: "変換オプション", en: "Conversion Options" },
        targetOptions: { ja: "変換対象オプション", en: "Conversion Targets" },
        postOptions: { ja: "後処理オプション", en: "Post-processing Options" },
        ignoreSpecifiedSwatches: { ja: "指定したグローバルスウォッチを無視", en: "Ignore specified global swatches" },
        ignoreAllKinds: { ja: "指定スウォッチを無視", en: "Ignore specified swatches" },
        ignoreSpecifiedSwatchesHelp: { ja: "指定色を使うオブジェクト全体を除外します。", en: "Skip entire objects using checked swatches." },
        ignoredSwatchList: { ja: "無視するスウォッチ", en: "Swatches to ignore" },
        noLinkedSwatches: { ja: "対象のスウォッチがありません。", en: "No eligible swatches." },
        swatchListReadFailed: { ja: "スウォッチを取得できませんでした。", en: "Could not read the swatches." },
        swatchListPartial: { ja: "取得できなかったスウォッチ: {count}件", en: "Unreadable swatches: {count}" },
        swatchGlobal: { ja: "グローバル", en: "Global color" },
        swatchSpot: { ja: "特色", en: "Spot color" },
        swatchRegistration: { ja: "レジストレーション", en: "Registration" },
        swatchGradient: { ja: "グラデーション", en: "Gradient" },
        ignoredObjects: { ja: "無視件数", en: "Ignored objects" },
        ignoredSwatchesResult: { ja: "選択内での無視スウォッチ", en: "Ignored swatches in selection" },
        saturationBoost: { ja: "彩度補正", en: "Saturation boost" },
        saturationBoostHelp: { ja: "色相を保ちながら彩度を上げます。", en: "Boost saturation while preserving hue." },
        saturationAmount: { ja: "彩度", en: "Amount" },
        saturationAmountHelp: { ja: "彩度の増加率です。", en: "Target increase." },
        kBoost: { ja: "Kブースト", en: "K boost" },
        rgbBlack: { ja: "RGBブラックや黒に近い混色をK100にする", en: "Set RGB black and near-blacks to 100% K" },
        widerBlack: { ja: "K100%にする対象カラーを広げる", en: "Expand the range of colors set to 100% K" },
        widerBlackHelp: { ja: "少し明るい混色も対象にします。濃紺や濃茶に注意。", en: "Include lighter near-blacks. Check dark blues and browns." },
        rgbBlackHelp: { ja: "黒に近い混色をK100にします。濃紺や濃茶も対象です。", en: "Near-blacks, including some dark blues and browns, become 100% K." },
        rgbBlackWideHelp: { ja: "対象を拡張中。少し明るい混色もK100にします。", en: "Expanded range. Lighter near-blacks also become 100% K." },
        grayBoost: { ja: "グレートーンをK版のみにする", en: "Convert gray tones to K only" },
        grayBoostHelp: { ja: "グレーをK単色にします。暗部は明るくなる場合があります。", en: "Convert grays to K only. Shadows may lighten." },
        legacyGrayBoostHelp: { ja: "グレーを明るさの近いK単色にします。", en: "Match grays with K alone." },
        darkBoost: { ja: "暗い低彩度カラーをK版のみにする", en: "Convert dark, low-saturation colors to K only" },
        darkBoostHelp: { ja: "暗く彩度の低い色をK単色にします。暗部が明るくなる場合があります。", en: "Convert muted dark colors to K only. Shadows may lighten." },
        legacyDarkBoostHelp: { ja: "K95%以上に相当する濃紺や濃茶も対象です。", en: "Includes dark blues and browns equivalent to 95% K or more." },
        fit: { ja: "0%と100%に両端をフィット", en: "Snap ink values to 0% and 100%" },
        fitHelp: { ja: "指定範囲の端を0％・100％に揃えます。白になる色は除きます。", en: "Snap to 0% or 100% unless the result would be white." },
        skipWhite: { ja: "白になる色は処理しない", en: "Skip colors that would round to white" },
        skipWhiteHelp: { ja: "白になる場合は丸める前の値を残します。", en: "Keep the unrounded values if rounding would produce white." },
        rounding: { ja: "数値を刻む", en: "Round CMYK values" },
        roundingHelp: { ja: "各版を四捨五入します。かなり色が変わります。", en: "Round each ink. Colors can change considerably." },
        skipGradients: { ja: "グラデーション（メッシュ含む）を変換しない", en: "Skip gradients (including meshes)" },
        targetOptionsHelp: { ja: "アピアランスやリピート（ラジアル、グリッド、ミラー）も対象です。", en: "Includes Appearance panel paints and radial, grid or mirror repeats." },
        skipGradientsHelp: { ja: "フリーグラデーションも保持。単色の塗り・線は変換します。", en: "Keep freeform gradients too. Solid fills and strokes still convert." },
        legacySkipGradientsHelp: { ja: "単色の塗り・線は変換します。", en: "Solid fills and strokes still convert." },
        avoidAutoBlackOverprint: { ja: "K100の自動墨ノセを回避", en: "Avoid automatic overprint for K100" },
        avoidAutoBlackOverprintHelp: { ja: "K100/Y1.01％のスウォッチを作成・再利用し、墨ノセを解除します。", en: "Create or reuse a K100/Y1.01% global swatch and clear overprint." },
        autoBlackOverprintNotice: {
            ja: "自動墨ノセを避けるため、K100のオブジェクトに\nK100/Y1のグローバルスウォッチを適用しました。\nノセにしたいものは個別に選択し、K100にしてください。",
            en: "To prevent automatic black overprinting, K100 objects now use\na K100/Y1 global swatch. To overprint individual objects,\nselect them and set them to K100."
        },
        cancel: { ja: "キャンセル", en: "Cancel" },
        requireCMYK: { ja: "CMYKドキュメントで実行してください", en: "Run this script in a CMYK document." },
        requireSelection: { ja: "選択してから実行してください", en: "Select objects before running this script." },
        completionTitle: { ja: "変換処理が完了しました", en: "Conversion complete" },
        selectedObjects: { ja: "選択オブジェクト数", en: "Selected objects" },
        selectedObjectsUnit: { ja: "件", en: "objects" },
        processingTime: { ja: "処理時間", en: "Processing time" },
        skippedCount: { ja: "未適用件数", en: "Skipped items" },
        skippedCountUnit: { ja: "件", en: "items" },
        retryButton: { ja: "分割して再実行", en: "Expand and Run Again" },
        expansionTitle: { ja: "除外項目を含む分割対象", en: "Objects with exclusions in the expansion selection" },
        expansionBlend: { ja: "ブレンド内", en: "In blends" },
        expansionSymbol: { ja: "シンボル内", en: "In symbols" },
        expansionSwatch: { ja: "無視スウォッチ（{kind}）", en: "Ignored swatch ({kind})" },
        expansionIncomplete: { ja: "内部をすべて確認できなかった対象", en: "Objects not fully inspected" },
        expansionUnavailable: { ja: "分割対象の除外項目を確認できませんでした。", en: "Could not check exclusions before expansion." },
        selectiveExpansion: {
            ja: "指定した色とグラデーションを保護しながら、必要な項目を分割します。",
            en: "Only the required components are expanded to preserve excluded paints."
        },
        expansionWarning: {
            ja: "分割・拡張で除外した色が変換される場合があります。",
            en: "Expansion may cause excluded colors to be converted."
        },
        expansionOverlap: { ja: "同じ対象を複数の項目に数えています。", en: "Some objects appear in more than one category." },
        selectAndExit: { ja: "選択して終了", en: "Select and Exit" },
        reduceChroma: { ja: "低彩度の色の補正を弱める", en: "Reduce boost for low-chroma colors" },
        saturationCurveHelp: { ja: "横は元の彩度、縦は増加率。破線は通常の補正です。", en: "Original chroma vs. boost. Dashes show the normal boost." },
        reduceChromaHelp: { ja: "彩度が低いほど補正を弱めます。", en: "Apply less boost to muted colors." },
        restoreExit: { ja: "元の選択に戻して終了", en: "Restore Selection and Exit" },
        skippedExit: { ja: "未適用を選択して終了", en: "Select Skipped and Exit" },
        keepNote: {
            ja: "分割対象は塗り・線ともに未変換です。分割後に一度だけ変換します。\nどちらの終了ボタンを選んでも、分割対象の色は変わりません。\n分割すると文字はアウトラインになります。",
            en: "Pending fills and strokes are converted once after expansion.\nBoth exit buttons leave pending colors unchanged.\nExpanding text converts it to outlines."
        },
        restoreFailed: { ja: "元の選択を復元できませんでした。選択範囲を確認してください。", en: "Could not restore the original selection. Check the selected objects." },
        preset: { ja: "プリセット", en: "Preset" },
        presetDefault: { ja: "GCR変換初期設定", en: "GCR Defaults" },
        presetDefaultHelp: { ja: "オプション未選択時は通常のGCR変換を行います。", en: "With no options selected, standard GCR conversion applies." },
        presetSavedPrefix: { ja: "（保存済み）", en: "(Saved) " },
        presetCustom: { ja: "カスタム", en: "Custom" },
        presetSave: { ja: "保存…", en: "Save…" },
        presetDelete: { ja: "削除…", en: "Delete…" },
        presetName: { ja: "プリセット名", en: "Preset name" },
        presetTitle: { ja: "プリセットを保存", en: "Save preset" },
        presetSaveOK: { ja: "保存", en: "Save" },
        presetDeleteTitle: { ja: "プリセットを削除", en: "Delete preset" },
        presetDeleteOK: { ja: "削除", en: "Delete" },
        presetOverwriteOK: { ja: "上書き", en: "Overwrite" },
        presetOverwrite: { ja: "同じ名前のプリセットを上書きします。", en: "This will overwrite the preset with the same name." },
        presetDeleteConfirm: { ja: "「{name}」を削除しますか？", en: "Delete “{name}”?" },
        presetInvalid: { ja: "予約名を避け、1〜40文字で入力してください。", en: "Use 1–40 characters and avoid reserved names." },
        presetReadError: { ja: "プリセットを読み込めません。保存と削除を停止しました。", en: "Could not read presets. Saving and deletion are disabled." },
        presetWriteError: { ja: "プリセットを更新できません。保存先とファイルの変更を確認してください。", en: "Could not update presets. Check the folder and whether the file changed." },
        presetUnknown: { ja: "指定したスウォッチの定義を特定できないため、保存できません。", en: "Cannot save. A selected swatch definition could not be identified." },
        presetMissing: { ja: "見つからないスウォッチがあります（{count}件）", en: "Missing or changed swatches ({count})" },
        presetChanged: { ja: "スウォッチの定義が変わったため、変換を中止しました。もう一度実行してください。", en: "Swatch definitions changed. Conversion stopped. Please run again." },
        presetWarningHelp: { ja: "除外しない色", en: "Unmatched" },
        presetOpen: { ja: "▶ 詳細を開く", en: "▶ Show details" },
        presetClose: { ja: "▼ 詳細を閉じる", en: "▼ Hide details" },
        presetNone: { ja: "設定なし", en: "None" },
        presetSat: { ja: "彩度を{amount}%上げる", en: "Increase saturation by {amount}%" },
        presetStep: { ja: "数値を{amount}%刻みにする", en: "Round to {amount}% increments" },
        presetBounds: { ja: "{bounds}にフィット", en: "Snap {bounds}" },
        presetLow: { ja: "{amount}%以下を0%", en: "≤{amount}% to 0%" },
        presetHigh: { ja: "{amount}%以上を100%", en: "≥{amount}% to 100%" },
        presetNoBounds: { ja: "両端をフィット（上下限の指定なし）", en: "Snap values (no limits set)" },
        previous: { ja: "前回設定を使用", en: "Use previous settings" },
        previousHelp: { ja: "起動中の前回設定を呼び出します。オフで元に戻ります。", en: "Recall this session’s last settings. Uncheck to restore your edits." },
        previousMissing: { ja: "名前と種類から特定できなかったスウォッチが{count}件あります。無視するスウォッチを確認してください。", en: "Could not uniquely match {count} swatch(es) by name and type. Check the ignored swatches." },
        previousFailed: { ja: "前回設定を読み込めませんでした。", en: "Could not load the previous settings." },
        saveFailed: { ja: "今回の設定を記憶できませんでした。", en: "Could not remember these settings." },
        retryTitle: { ja: "分割・拡張後の変換結果", en: "Conversion Results After Expansion" },
        heldNote: {
            ja: "親の外観を保つため、該当グループ全体を未変換にしています。",
            en: "Groups with appearance attributes are held in full until expansion."
        },
        converting: { ja: "CMYK値を変換しています…", en: "Converting CMYK values…" },
        expanding: { ja: "オブジェクトを分割・拡張して変換しています…", en: "Expanding and converting objects…" },
        expandingAppearance: { ja: "アピアランスを分割して変換しています…", en: "Expanding appearance and converting colors…" },
        appearanceButton: { ja: "アピアランスを分割して変換", en: "Expand Appearance and Convert" },
        appearanceNote: {
            ja: "通常の分割で表示範囲が変わるため、親グループを元に戻しました。\nアピアランスの分割が必要なグループ　%1件\n分割すると効果や文字の編集ができなくなる場合があります。\n該当するグループだけを同じ設定で変換します。",
            en: "Expansion changed the visible bounds. The affected groups were restored.\nGroups requiring Expand Appearance  %1\nEffects and text may no longer be editable after expansion.\nOnly these groups will be converted with the same settings."
        },
        priorNote: {
            ja: "前の段階で未適用のまま残った%1件も選択しています。",
            en: "Previously skipped objects also selected  %1"
        },
        reportTypes: { ja: "種類", en: "Types" },
        reportReasons: { ja: "停止理由", en: "Reasons for Stopping" },
        reportStop: { ja: "停止理由と対処方法", en: "Reason and Next Steps" },
        reportExpand: { ja: "分割・拡張について", en: "About Expansion" },
        reportAppearance: { ja: "アピアランスの分割", en: "Expand Appearance" },
        reportOverprint: { ja: "オーバープリント", en: "Overprint" },
        blendWarning: {
            ja: "色変化の大きい描画モードが使われています",
            en: "These blending modes may cause large color shifts"
        },
        blendStages: {
            ja: ["初回", "分割・拡張後", "アピアランス分割後"],
            en: ["Initial", "After Expand", "After Expand Appearance"]
        },
        blendNames: {
            ja: ["スクリーン", "オーバーレイ", "ソフトライト", "ハードライト", "覆い焼きカラー", "焼き込みカラー",
                 "比較（暗）", "比較（明）", "差の絶対値", "除外", "色相", "彩度", "カラー", "輝度"],
            en: ["Screen", "Overlay", "Soft Light", "Hard Light", "Color Dodge", "Color Burn",
                 "Darken", "Lighten", "Difference", "Exclusion", "Hue", "Saturation", "Color", "Luminosity"]
        },
        "manual.selected": { ja: "未変換のグループを選択しました　%1件", en: "Unconverted groups selected  %1" },
        "manual.details": { ja: "詳細…", en: "Details\u2026" },
        heldCount: { ja: "安全に処理できないため保留", en: "Left unchanged for safety" },
        heldPath: { ja: "検査時のレイヤー内の順番を、上から階層ごとに示しています。", en: "Numbers show the order from the top at each level when inspected." },
        heldRepeat: { ja: "リピートごと保留", en: "Entire repeat left unchanged" },
        heldGroup: { ja: "親グループごと保留", en: "Parent group left unchanged" },
        heldTitle: { ja: "未適用の対象と理由", en: "Skipped Objects and Reasons" },
        heldDetails: { ja: "対象と理由…", en: "Objects and Reasons…" },
        "held.overflow": { ja: "文字があふれているため、分割すると一部が失われます。", en: "Expansion would discard overset text." },
        "held.noGlyph": { ja: "空白や改行だけで、アウトラインにできる文字がありません。", en: "There are no visible characters to outline." },
        "held.repeatUnknown": { ja: "この版では、リピートの内部にある文字を確認できません。", en: "This version cannot check text inside a repeat." },
        "held.textUnknown": { ja: "文字の表示範囲を確認できません。", en: "The visible text range could not be verified." },
        "held.smallParent": { ja: "線幅を除く親の幅または高さが0.01 pt以下で、子だけを分割できません。", en: "The parent is at most 0.01 pt wide or tall without strokes. Its children cannot be expanded separately." },
        "held.boundsUnknown": { ja: "親グループの境界を確認できません。", en: "The parent group bounds could not be verified." },
        "held.livePattern": { ja: "パターンを含むライブペイントの色を安全に変更できません。", en: "Live Paint with pattern fills or strokes cannot be recolored safely." },
        "manual.title": { ja: "未変換グループの詳細", en: "Unconverted Group Details" },
        "manual.owners": { ja: "分割対象の内訳（オブジェクト数）", en: "Expansion targets (objects)" },
        "manual.paints": { ja: "パターンの使用箇所（オブジェクト数）", en: "Pattern usage (objects)" },
        "manual.reasons": { ja: "自動処理を止めた主な理由（グループ数）", en: "Primary reason (groups)" },
        "manual.more": { ja: "関連する項目（グループ数・重複あり）", en: "Related findings (groups, may overlap)" },
        "manual.bounds": { ja: "親グループの表示範囲が変化", en: "Parent bounds changed" },
        "manual.protected": { ja: "無視指定の対象を含む", en: "Contains excluded artwork" },
        "manual.unknown": { ja: "外観や内部構造を確認できない", en: "Appearance or contents could not be verified" },
        "manual.partial": { ja: "確認できない項目あり", en: "Incomplete inspection" },
        "manual.fill": { ja: "無視指定のグラデーション塗り", en: "Excluded gradient fill" },
        "manual.stroke": { ja: "無視指定のグラデーション線", en: "Excluded gradient stroke" },
        "manual.mesh": { ja: "無視指定のメッシュ", en: "Excluded mesh" },
        "manual.gradient": { ja: "グラデーションスウォッチ", en: "Gradient swatch" },
        "manual.global": { ja: "グローバルカラー", en: "Global color" },
        "manual.spot": { ja: "特色", en: "Spot color" },
        "manual.registration": { ja: "レジストレーション", en: "Registration" },
        "manual.path": { ja: "通常パス", en: "Paths" },
        "manual.compound": { ja: "複合パス", en: "Compound paths" },
        "manual.text": { ja: "テキスト", en: "Text" },
        "manual.symbol": { ja: "シンボル", en: "Symbols" },
        "manual.blend": { ja: "ブレンド", en: "Blends" },
        "manual.plugin": { ja: "プラグインオブジェクト", en: "Plug-in objects" },
        "manual.other": { ja: "その他", en: "Other" },
        "manual.patternFill": { ja: "パターン塗り", en: "Pattern fills" },
        "manual.patternStroke": { ja: "パターン線", en: "Pattern strokes" },
        "manual.imageFill": { ja: "画像を含むパターン塗り", en: "Pattern fills containing raster images" },
        "manual.imageStroke": { ja: "画像を含むパターン線", en: "Pattern strokes containing raster images" },
        "manual.patterns": { ja: "パターンの種類", en: "Distinct patterns" },
        "manual.name": { ja: "パターン名", en: "Pattern name" },
        "manual.reverted": { ja: "分割すると親グループの表示範囲が変わるため、", en: "Expansion changed the parent group bounds." },
        "manual.restored": { ja: "分割前の状態に戻しました。", en: "The affected groups were restored." },
        "manual.image": { ja: "パターン内の画像部分はGCR変換できません。", en: "GCR cannot convert raster images inside patterns." },
        "manual.keep": { ja: "無視設定を守るため、分割せずに残しました。", en: "Groups were left intact to respect exclusions." },
        "manual.check": { ja: "分割前にアピアランスや内部構造を確認してください。", en: "Check appearance and contents before expanding." },
        manualNote: {
            ja: "手動確認が必要なグループ　%1件\n外観や無視設定を維持できるか確認できないため、\n未変換のまま選択しています。",
            en: "Groups requiring manual review  %1\nTheir appearance or exclusions could not be verified.\nThese groups remain selected and unconverted."
        },
        deferredRetryNote: {
            ja: "分割対象は塗り・線ともに未変換です。分割後に一度だけ変換します。\n「選択して終了」ではそのまま残します。\n分割すると文字はアウトラインになります。",
            en: "Pending fills and strokes are converted once after expansion.\nSelect and Exit leaves them unchanged.\nExpanding text converts it to outlines."
        },
        retryNote: {
            ja: "必要な箇所を分割・拡張し、同じ設定で一度だけ再変換します。\n処理済みの塗り・線も対象です。\n文字はアウトライン化されます。",
            en: "Expand as needed and convert once with the same settings.\nThis includes previously converted fills and strokes.\nExpanding text converts it to outlines."
        },
        confirmTree: { ja: "変換後に対象の構成やロック状態を確認できませんでした。\n未適用の選択とレイヤーパネルを確認してください。", en: "The structure or lock state could not be verified after conversion.\nCheck the skipped selection and the Layers panel." },
        confirmMissing: { ja: "変換後の選択を確認する情報がありません。\n処理済みの色と未適用の選択を確認してください。", en: "The selection check was unavailable after conversion.\nCheck the converted colors and the skipped selection." },
        retrySelectionError: { ja: "未適用オブジェクトの選択を復元できませんでした。", en: "Could not restore the skipped selection." },
        retryFileError: { ja: "分割・拡張用の一時ファイルを作成できませんでした。", en: "Could not create the temporary Expand action." },
        retryFailed: { ja: "再変換を中止しました。分割・拡張の状態を確認してください。", en: "Conversion stopped. Check the state of the expanded artwork." },
        retryEmpty: { ja: "分割・拡張後の選択がありません。", en: "Nothing is selected after expansion." },
        initialStopTitle: { ja: "変換を開始できませんでした", en: "Conversion could not start" },
        snapshotFailed: {
            ja: "元の選択範囲を記録できませんでした。\nグループや複合パスを含む場合は、対象を分けて選び直してください。",
            en: "The original selection could not be recorded.\nTry selecting groups or compound paths separately."
        },
        updateForText: {
            ja: "文字の欠落を防ぐため、今回は分割できません。\nIwashiKit 1.0.4以降に更新するか、該当する対象を除いてください。",
            en: "Expansion is unavailable to prevent text loss.\nUpdate to IwashiKit 1.0.4 or later or exclude the listed objects."
        },
        retryStopTitle: { ja: "分割・再変換を中止しました", en: "Expansion and retry stopped" },
        retryAppearance: {
            ja: "親グループの外観を保つため、分割を中止しました。\n親グループを選び、次の項目を確認してください。\nアピアランスパネル　塗り、線、効果\n透明パネル　不透明度、描画モード、描画の分離など",
            en: "Expansion stopped to preserve the parent group’s appearance.\nSelect the parent group and check these settings.\nAppearance panel — fills, strokes and effects\nTransparency panel — opacity, blending mode and isolation"
        },
        retryBounds: {
            ja: "分割すると親グループの表示範囲が変わるため、\n分割前の状態に戻しました。\n初回の変換結果は残っています。\n親グループの効果や線の太さを確認してください。",
            en: "Expansion changed the visible bounds of the parent group.\nThe artwork was restored to its state before expansion.\nThe initial conversion was preserved.\nCheck the group’s effects and stroke widths."
        },
        retrySmall: {
            ja: "親グループの幅または高さが0.01 pt以下です。\n親を含めずに子だけを安全に選択できません。",
            en: "The parent group is at most 0.01 pt wide or tall.\nIts children cannot be safely selected on their own."
        },
        retrySpacer: {
            ja: "子だけを選択するための一時パスによって、\n親グループの境界が変わりました。\n分割前の状態に戻しました。",
            en: "A temporary path used to select the children changed\nthe bounds of the parent group.\nThe artwork was restored to its state before expansion."
        },
        retryOwner: {
            ja: "一時パスが元の親グループ内に見つかりません。\n誤った削除を防ぐため、分割前の状態に戻しました。",
            en: "The temporary path was no longer in the original group.\nTo prevent deleting the wrong path, the artwork was\nrestored to its state before expansion."
        },
        retryDocument: { ja: "初回変換時と異なるドキュメントが開かれています。\n元のドキュメントと選択範囲を確認してください。", en: "A different document is active.\nCheck the original document and its selection." },
        retrySession: { ja: "初回変換の再処理情報が無効か、使用済みです。\n処理済みの色を確認してから対象を選び直してください。", en: "The retry request is no longer valid or has already been used.\nCheck converted colors before selecting the artwork again." },
        selectionChanged: {
            ja: "選択内容を確認できなかったため、変換を開始しませんでした。\n対象を選び直してから実行してください。",
            en: "Conversion did not start because the selection could not be verified.\nSelect the objects again and retry."
        },
        treeChanged: {
            ja: "対象の構成や編集状態を確認できなかったため、分割を中止しました。\n前の段階の変換結果は残っています。",
            en: "Expansion stopped because the artwork could not be verified.\nThe previous conversion results have been preserved."
        },
        reviewTitle: { ja: "未変換グループの確認", en: "Review Unconverted Groups" },
        retryMismatch: { ja: "選択範囲と分割対象の一致を確認できませんでした。\n未適用オブジェクトの選択状態を確認してください。", en: "The selection could not be matched to the expansion targets.\nCheck which unapplied objects are selected." },
        retrySwatches: { ja: "無視するスウォッチを初回と同じ条件で特定できません。\nスウォッチの名前、種類、色を確認してください。", en: "The ignored swatches could not be matched reliably.\nCheck their names, types and colors." },
        retryNoTarget: { ja: "現在の選択範囲に自動分割できる対象がありません。", en: "The current selection has no targets for automatic expansion." },
        retryLimit: { ja: "自動分割が上限の10回に達しました。", en: "Automatic expansion reached the limit of 10 passes." },
        retryUnchanged: { ja: "分割対象が同じ状態を繰り返したため、分割を終了しました。", en: "Expansion stopped because the same target state recurred." },
        retryExhausted: { ja: "これ以上自動分割できる対象がありません。", en: "No further targets for automatic expansion were found." },
        retryCheck: { ja: "分割済みの箇所がないか、ヒストリーを確認してください。", en: "Check the History panel for any expansion already performed." },
        retryReverted: { ja: "分割または再変換に失敗しました。\n初回変換の結果は維持されています。", en: "Expansion or conversion failed.\nThe initial conversion has been preserved." },
        retryRecovery: { ja: "分割前の状態への復元を確認できません。\n再実行せず、アートワークとヒストリーを確認してください。", en: "Could not verify recovery.\nCheck the artwork and History panel before retrying." },
        retryApplyError: { ja: "分割・拡張後の再変換に失敗しました。分割・拡張は取り消していません。", en: "Conversion failed after expansion. Expansion has not been undone." },

        skippedObjectsSelected: {
            ja: "未適用オブジェクトを選択しました。分割・拡張が可能なオブジェクトは処理してから、再度実行してください。",
            en: "Unapplied objects were selected. For objects that can be divided or expanded, process them first and run the script again."
        },
        skippedObjectsPartiallySelected: {
            ja: "未適用オブジェクト{total}件のうち{selected}件を選択しました。\n選択できなかったオブジェクトがあります。",
            en: "Selected {selected} of {total} unapplied objects.\nSome objects could not be selected."
        },
        secondsUnit: { ja: "秒", en: "sec" },
        changedObjects: { ja: "変更したオブジェクト", en: "Changed objects" },
        processInkObjects: { ja: "うち特色・レジストレーションをCMYK化", en: "Spot / registration to CMYK" },
        inkSwatchHelp: { ja: "トンボを残すにはレジストレーションを指定。", en: "Check Registration to keep print marks." },
        inkCountHelp: { ja: "一部だけ無視した場合は変更件数にも含みます。", en: "Partially protected objects may also count as changed." },
        kOnlyObjects: { ja: "うちK単色化", en: "Converted to K only" },
        kOnlyHelp: { ja: "混色がK単色になったオブジェクト数です。", en: "Objects with a mixed color converted to K only." },
        unsupportedObject: { ja: "未対応オブジェクト", en: "Unsupported objects" },
        BlendItem: { ja: "ブレンド", en: "Blend" },
        MeshItem: { ja: "グラデーションメッシュ", en: "Gradient mesh" },
        RasterItem: { ja: "ラスタ画像", en: "Raster image" },
        PlacedItem: { ja: "配置画像", en: "Placed image" },
        SymbolItem: { ja: "シンボル", en: "Symbol" },
        GraphItem: { ja: "グラフ", en: "Graph" },
        PluginItem: { ja: "プラグイン・特殊オブジェクト", en: "Plug-in or special object" },
        NonNativeItem: { ja: "非ネイティブオブジェクト", en: "Non-native object" },
        LegacyTextItem: { ja: "旧テキスト", en: "Legacy text" },
        CompoundPathItem: { ja: "複合パス（内部取得不可）", en: "Compound path (contents unavailable)" },
        TextFrame: { ja: "テキストフレーム（全体の選択が必要）", en: "Text frame (select the entire frame)" },
        RadialRepeat: { ja: "ラジアルリピート", en: "Radial repeat" },
        GridRepeat: { ja: "グリッドリピート", en: "Grid repeat" },
        Symmetry: { ja: "ミラーリピート", en: "Mirror repeat" },
        ConcentricRepeat: { ja: "リピート（種類不明）", en: "Repeat (unknown type)" },
        Unknown: { ja: "種別不明のオブジェクト", en: "Unknown object type" },
        unsupportedPaint: { ja: "非対応の塗り・線（プラグインから内訳の通知なし）", en: "Unsupported fill or stroke (no details from plug-in)" },
        "paint.pattern": { ja: "パターン", en: "Pattern" },
        "paint.spot": { ja: "特色", en: "Spot color" },
        "paint.registration": { ja: "レジストレーション", en: "Registration color" },
        "paint.rgb": { ja: "RGBカラー", en: "RGB color" },
        "paint.globalRGB": { ja: "グローバルRGBカラー", en: "Global RGB color" },
        "paint.lab": { ja: "Labカラー", en: "Lab color" },
        "paint.custom": { ja: "カスタムカラー", en: "Custom color" },
        "paint.gradient": { ja: "グラデーション", en: "Gradient" },
        "paint.advanced": { ja: "複雑なアピアランス", en: "Complex appearance" },
        "paint.unknown": { ja: "種類を識別できないカラー", en: "Unrecognized color type" },
        "part.fill": { ja: "塗り", en: "fill" },
        "part.stroke": { ja: "線", en: "stroke" },
        "part.textFill": { ja: "文字の塗り", en: "text fill" },
        "part.textStroke": { ja: "文字の線", en: "text stroke" },
        "part.appearance": { ja: "アピアランス", en: "appearance" },
        "part.content": { ja: "オブジェクト内部", en: "object contents" },
        paintLabel: { ja: "{color}（{part}）", en: "{color} ({part})" },
        paintStopLabel: { ja: "{color}（{part}のグラデーション停止点）", en: "{color} (gradient stop in {part})" },
        multipleReasons: { ja: "複数の理由に該当するオブジェクトがあります。", en: "Some objects appear under more than one reason." },
        selectedWithPaint: { ja: "未適用の箇所があるオブジェクトを選択しました。", en: "Selected objects with unapplied changes." },
        gcrConversion: { ja: "GCRの計算が完了しなかったため、書き戻しを中止しました。", en: "GCR calculation failed. No changes were written." },
        readFailed: { ja: "属性・色の取得失敗", en: "Could not read attributes or colors" },
        issues: { ja: "処理エラー", en: "Processing errors" },
        opacityReadFailed: { ja: "不透明度の確認不可", en: "Could not determine opacity" },
        autoBlackOverprintNameConflict: { ja: "墨ノセ回避スウォッチと同名の別の色あり", en: "Overprint avoidance swatch name is already used" },
        otherSkip: { ja: "その他", en: "Other" },
        swatchCatalogChanged: { ja: "文書またはスウォッチ一覧が変わりました。もう一度実行してください。", en: "The document or swatch list changed. Run the script again." },
        applyReverted: { ja: "書き戻し中にエラーが発生し、変更を取り消しました。", en: "A write error occurred and the changes were reverted." },
        rollbackFailed: { ja: "書き戻し中にエラーが発生し、変更を取り消せませんでした。", en: "A write error occurred and the changes could not be reverted." },
        applyFailed: { ja: "GCR を適用できませんでした。", en: "Could not apply GCR." }
    };

    function uiText(key) {
        var entry = UI_TEXT[key];
        if (!entry) return key;
        var locale = currentLocaleCode();
        return entry[locale] || entry.ja || entry.en || key;
    }

    function uiFormat(key, values) {
        var s = uiText(key);
        for (var name in values) {
            s = s.replace(new RegExp("\\{" + name + "\\}", "g"), values[name]);
        }
        return s;
    }

    // Peak target for L* >= 50 and at least two inks >= 10%. Fixed 40% axis.
    function addSaturationGraph(parent, enabled, amount, reduce) {
        var row = parent.add('group');
        row.margins = [18, 0, 0, 0];
        var graph = row.add('statictext', undefined, '');
        graph.preferredSize = graph.minimumSize = graph.maximumSize = [280, 52];
        graph.helpTip = uiText('saturationCurveHelp');
        var g = graph.graphics;
        function pen(rgb, width) { return g.newPen(g.PenType.SOLID_COLOR, rgb, width); }
        var ink = pen([0.02,0.45,0.66,1], 1.8), reference = pen([0.44,0.44,0.44,1], 1);
        var font = ScriptUI.newFont('dialog', 'REGULAR', 10);
        var bg = g.newBrush(g.BrushType.SOLID_COLOR, [1,1,1,1]);
        var grid = pen([0.82,0.82,0.82,1], 1), label = pen([0.29,0.29,0.29,1], 1);
        function height(c, pct, soft) {
            var t = Math.min(1, c / 30);
            var weight = c < 2 ? 0 : t*t*(3-2*t);
            return 37 - 33 * pct / 40 * weight * (soft ? weight : 1);
        }
        // The plot background is white. Blend the line color at 14% before
        // drawing the grid so that grid and dashed comparison stay legible.
        var area = g.newBrush(g.BrushType.SOLID_COLOR, [0.8628,0.923,0.9524,1]);
        function trace(pct, soft, dashed) {
            g.newPath();
            for (var i = 0; i <= 240; ++i) {
                var y = height(i / 6, pct, soft);
                if (!i || (dashed && i % 7 < 3)) g.moveTo(30+i, y);
                else g.lineTo(30+i, y);
            }
        }
        graph.onDraw = function () {
            var pct = enabled.value ? readDropdownInt(amount,10) : 0;
            g.newPath(); g.rectPath(0,0,280,52); g.fillPath(bg);
            if (pct) {
                trace(pct,reduce.value,false);
                g.lineTo(270,37); g.closePath(); g.fillPath(area);
            }
            g.newPath();
            for (var i = 0; i <= 4; ++i) {
                g.moveTo(30+60*i,4); g.lineTo(30+60*i,37);
            }
            for (var j = 0; j <= 2; ++j) {
                g.moveTo(30,4+16.5*j); g.lineTo(270,4+16.5*j);
            }
            g.strokePath(grid);
            g.drawString('40%',label,2,0,font);
            g.drawString('C*',label,2,38,font);
            for (i = 0; i <= 4; ++i) g.drawString(String(i*10),label,(i ? 24 : 27)+60*i,38,font);
            if (pct && reduce.value) {
                trace(pct,false,true);
                g.strokePath(reference);
            }
            trace(pct,reduce.value,false);
            g.strokePath(ink);
        };
        return function () { graph.notify('onDraw'); };
    }

    // Sampled K-only L* at 5% intervals, Japan Color 2001 Coated.
    // Keep settings 5/6 on the legacy graph scales.
    var lightness = [100.0, 97.474, 94.5466, 91.4675, 88.2705, 84.9663, 81.561, 78.0469, 74.3949, 70.5821, 66.5931, 62.4525, 58.2016, 53.8771, 49.4485, 44.8361, 39.9678, 34.8284, 29.4975, 23.6366, 18.9675];
    function legacyThreshold(q, dark) {
        if (dark) {
            if (q <= 50) return 0;
            return q >= 95 ? 20 : Math.pow(q - 50, 3) / (700 * (95 - q));
        }
        var i = Math.min(19, Math.floor(q / 5));
        var L = lightness[i] + (lightness[i+1] - lightness[i]) * (q / 5 - i);
        if (L >= 95) return 0;
        var t = Math.min(1, (95 - L) / 50);
        return 1 + 10.5 * t * t * (3 - 2 * t);
    }

    function addLegacyCurve(panel, check, dark) {
        var row = panel.add("group");
        row.margins = [18, 1, 0, dark ? 4 : 10];
        var graph = row.add("statictext", undefined, "");
        graph.preferredSize = graph.minimumSize = graph.maximumSize = [280, 52];
        graph.helpTip = check.helpTip;
        var w = 280, h = 43, points = [];
        var x, step, shade, ramp = [];
        var start = dark ? 140 : 28;
        for (x = start; x <= w; x++) {
            var v = legacyThreshold(100 * x / w, dark);
            if (v >= 20) {
                points.push([x, 0]);
                break;
            }
            points.push([x, h - h * v / 20]);
        }
        var g = graph.graphics;
        function brush(rgb) { return g.newBrush(g.BrushType.SOLID_COLOR, rgb); }
        function pen(rgb) { return g.newPen(g.PenType.SOLID_COLOR, rgb, 1.8); }
        function box(b, left, top, width, height) {
            g.newPath();
            g.rectPath(left, top, width, height);
            g.fillPath(b);
        }
        var bg = brush([0.99,0.99,0.99,1]);
        var grid = brush([0.88,0.88,0.88,1]);
        var fills = [brush([0.82,0.82,0.82,1]), brush(dark ? [0.99,0.79,0.61,1] : [0.63,0.87,0.81,1])];
        var edges = [pen([0.53,0.53,0.53,1]), pen(dark ? [0.72,0.29,0.04,1] : [0.03,0.46,0.38,1])];
        var accent = dark ? [brush([0.74,0.74,0.74,1]), brush([0.96,0.65,0.42,1])] : null;
        for (step = 0; step < w; step += 2) {
            shade = 1 - 0.93 * step / (w - 2);
            ramp.push(brush([shade,shade,shade,1]));
        }
        function trace(curve) {
            g.newPath();
            g.moveTo(curve[0][0],curve[0][1]);
            for (var i = 1; i < curve.length; i++) g.lineTo(curve[i][0],curve[i][1]);
        }
        graph.onDraw = function () {
            var on = check.value ? 1 : 0;
            box(bg,0,0,w,h);
            box(grid,w/2,0,1,h);
            trace(points);
            if (dark) g.lineTo(w,0);
            g.lineTo(w,h);
            g.lineTo(points[0][0],h);
            g.closePath();
            g.fillPath(fills[on]);
            if (dark) box(accent[on],w * 0.95,0,w * 0.05,h);
            trace(points);
            g.strokePath(edges[on]);
            for (var i = 0; i < ramp.length; i++) box(ramp[i],i*2,h+2,2,7);
        };
        check.onClick = function () { graph.notify("onDraw"); };
    }

    // All three diagrams use the same scale and the same reference profile.
    // X = L* 100 to 10, Y = C* 0 to 12. The strips show direction only.
    // Japan Color 2011 Coated. The AIP uses the active CMYK profile.
    function legacyBoostSettings() {
        return {
            grayTone: {startL:95, minChroma:1, blackChroma:4.5},
            darkColor: {startK:85, maxChroma:6.5, curveStrength:6, curveExponent:1.3},
            rgbBlack: {lightnessTolerance:2.5, startChroma:6, blackChroma:8, maxChroma:10}
        };
    }

    function addBoostGraph(panel, check, kind, settings, widerSettings) {
        settings = settings || legacyBoostSettings();
        var row = panel.add("group");
        row.margins = [18,1,0,kind === 2 ? 4 : 10];
        var graph = row.add("statictext", undefined, "");
        graph.preferredSize = graph.minimumSize = graph.maximumSize = [280,52];
        graph.helpTip = check.helpTip;
        // Japan Color 2011 Coated, K0 to K100 in 5% steps.
        var rampL=[100,96.822917,93.765318,90.834868,87.918198,84.885108,81.692708,
            78.451288,75.168508,71.876532,68.451291,64.725798,60.833335,56.908703,
            52.931988,48.871017,44.511336,39.394915,33.065259,25.822613,18.385418];
        var k100=rampL[20], w=280, h=43, g=graph.graphics, ramp=[], i;
        function x(l) { return (100-l)*w/90; }
        function y(c) { return h-Math.min(12,Math.max(0,c))*h/12; }
        var split=x(k100);
        function buildCurve(config) {
            var gray=config.grayTone, dark=config.darkColor, rgb=config.rgbBlack;
            var points=[], i, L, depth, t;
            if (kind === 0) {
                // The additional color difference and residual CMY tests are not shown.
                var start=Math.max(k100,gray.startL);
                for (i=0; i<=240; ++i) {
                    L=start-(start-10)*i/240;
                    t=start>k100 ? (start-L)/(start-k100) : 0;
                    points.push([x(L),y(start<=k100 ? 0 :
                        gray.minChroma+(gray.blackChroma-gray.minChroma)*0.5*t*(1+t))]);
                }
            } else if (kind === 1) {
                var k=dark.startK/5, j=Math.floor(k);
                var from=rampL[j]+(rampL[j+1]-rampL[j])*(k-j);
                for (i=0; i<=160; ++i) {
                    L=from-(from-10)*i/160;
                    depth=Math.max(0,(from-L)/(from-k100));
                    points.push([x(L),y(dark.maxChroma*(1-Math.exp(-dark.curveStrength*Math.pow(depth,dark.curveExponent))))]);
                }
            } else {
                // Schematic single arc through the chroma limit at K100. Keep the
                // same shadow endpoint when the highlight tolerance changes.
                var tol=rgb.lightnessTolerance, end=2.5*(1+Math.SQRT2), span=tol+end;
                var first=tol===0 ? rgb.blackChroma : rgb.startChroma;
                var range=rgb.maxChroma-first;
                var ratio=range>0 ? (rgb.maxChroma-rgb.blackChroma)/range : 0;
                var power=tol>0 && ratio>0 && ratio<1 ? Math.log(ratio)/Math.log(end/span) : 2;
                var left=Math.min(100,k100+tol), right=k100-end;
                for (i=0; i<=48; ++i) {
                    L=left-(left-right)*i/48;
                    t=Math.max(0,(L-right)/span);
                    if (rgb.blackChroma===first) t=Math.min(1,Math.max(0,(L-right)/end));
                    else if (rgb.blackChroma===rgb.maxChroma) t=Math.max(0,(L-k100)/tol);
                    points.push([x(L),y(rgb.maxChroma-range*Math.pow(t,power))]);
                }
                points.push([x(10),y(rgb.maxChroma)]);
            }
            // Split only the fill, without a seam or a line across the white background.
            var tail=[];
            for (i=1; i<points.length; ++i) {
                var a=points[i-1], b=points[i];
                if (a[0]<split && b[0]>=split) {
                    tail.push([split,a[1]+(b[1]-a[1])*(split-a[0])/(b[0]-a[0])]);
                }
                if (b[0]>split) tail.push(b);
            }
            return {points:points, tail:tail};
        }
        var normal=buildCurve(settings);
        var wider=widerSettings ? buildCurve(widerSettings) : null;
        var current=normal;
        function brush(c) { return g.newBrush(g.BrushType.SOLID_COLOR,c); }
        function pen(c) { return g.newPen(g.PenType.SOLID_COLOR,c,1.65); }
        var bg=brush([1,1,1,1]), grid=brush([0.89,0.89,0.89,1]);
        var deeper=[[0.37,0.75,0.66,1],[0.96,0.62,0.35,1],[0.68,0.55,0.92,1]];
        var shades=[brush([0.70,0.70,0.70,1]),brush(deeper[kind])];
        var colors=[[0.63,0.87,0.81,1],[0.99,0.79,0.61,1],[0.79,0.71,0.97,1]];
        var lines=[[0.03,0.46,0.38,1],[0.72,0.29,0.04,1],[0.40,0.23,0.72,1]];
        var fills=[brush([0.83,0.83,0.83,1]),brush(colors[kind])];
        var edges=[pen([0.54,0.54,0.54,1]),pen(lines[kind])];
        for (i=0; i<w; i+=2) {
            var shade=1-0.93*i/(w-2);
            ramp.push(brush([shade,shade,shade,1]));
        }
        function box(b,left,top,width,height) {
            g.newPath(); g.rectPath(left,top,width,height); g.fillPath(b);
        }
        function trace(points) {
            g.newPath();
            g.moveTo(points[0][0],points[0][1]);
            for (var j=1;j<points.length;++j) g.lineTo(points[j][0],points[j][1]);
        }
        graph.onDraw=function () {
            var on=check.value?1:0, points=current.points, tail=current.tail;
            box(bg,0,0,w,h+1);
            box(grid,Math.round(x(50)),0,1,h);
            trace(points);
            g.lineTo(points[points.length-1][0],h);
            g.lineTo(points[0][0],h);
            g.closePath();
            g.fillPath(fills[on]);
            if (tail.length>1) {
                g.newPath(); g.moveTo(split,h);
                for (var n=0;n<tail.length;++n) g.lineTo(tail[n][0],tail[n][1]);
                g.lineTo(tail[tail.length-1][0],h); g.closePath();
                g.fillPath(shades[on]);
            }
            trace(points); g.strokePath(edges[on]);
            for (var j=0;j<ramp.length;++j) box(ramp[j],2*j,h+2,2,7);
        };
        function redraw(useWider) {
            current=useWider && wider ? wider : normal;
            graph.helpTip=check.helpTip;
            graph.notify("onDraw");
        }
        check.onClick=function () { redraw(false); };
        return redraw;
    }

    // JSX defaults for a capable AIP. Sent with each request, never persisted.
    var K_BOOST_SETTINGS = {
        grayTone: {startL:95, minChroma:1, blackChroma:4.5},
        darkColor: {startK:85, maxChroma:6.5, curveStrength:6, curveExponent:1.3},
        rgbBlack: {lightnessTolerance:3, startChroma:6, blackChroma:8, maxChroma:10}
    };
    var WIDER_BLACK_SETTINGS = {
        grayTone: K_BOOST_SETTINGS.grayTone,
        darkColor: K_BOOST_SETTINGS.darkColor,
        rgbBlack: {lightnessTolerance:5, startChroma:7, blackChroma:10, maxChroma:12}
    };

    function addBlackOptions(panel, parent, curves, configurable) {
        parent.helpTip = uiText('rgbBlackHelp');
        var wider = configurable ? WIDER_BLACK_SETTINGS : null;
        var redraw = addBoostGraph(panel, parent, 2, curves, wider);
        if (!wider) return function () { return curves; };

        var row = panel.add('group');
        row.margins = [18, 0, 0, 0];
        var expand = row.add('checkbox', undefined, uiText('widerBlack'));
        expand.value = false;
        expand.enabled = parent.value;
        expand.helpTip = uiText('widerBlackHelp');
        function selected() {
            return parent.value && expand.value ? wider : curves;
        }
        function update() {
            expand.enabled = parent.value;
            var active = selected();
            parent.helpTip = uiText(active === wider ? 'rgbBlackWideHelp' : 'rgbBlackHelp');
            redraw(active === wider);
        }
        parent.onClick = expand.onClick = update;
        selected.widerCheck = expand;
        return selected;
    }

    function showConvertOptionsDialog(readSwatches) {
        var dialogMinWidth = 360;
        var dlg = new Window('dialog', uiText('optionsTitle'));
        var modernBoost = IwashiKitGCRBridge.supportsRGBBlack();
        var configurable = modernBoost && IwashiKitGCRBridge.supportsBoostSettings();
        var hasPrevious = IwashiKitGCRBridge.previousOptionsState();
        var sessionOptions = hasPrevious !== undefined && IwashiKitGCRBridge.supportsKeepSelection() && configurable;
        var columnSpacing = configurable ? 5 : dlg.spacing;
        dlg.orientation = 'row';
        dlg.alignChildren = ['left', 'top'];
        dlg.spacing = 0;
        dlg.preferredSize.width = dialogMinWidth;
        var leftColumn = dlg.add('group');
        leftColumn.orientation = 'column';
        leftColumn.alignChildren = 'fill';
        leftColumn.alignment = ['left', 'top'];
        leftColumn.margins = 0;
        leftColumn.spacing = columnSpacing;

        var presetHeader, presetSummary, presetUI, editColumn = leftColumn;
        function sectionColumn(gap) {
            var group = leftColumn.add('group');
            group.orientation = 'column';
            group.alignChildren = 'fill';
            group.margins = 0;
            group.spacing = gap;
            return group;
        }
        if (sessionOptions) {
            presetHeader = sectionColumn(2);
            presetSummary = sectionColumn(columnSpacing);
            editColumn = sectionColumn(columnSpacing);
        }
        var optionPanelWidth = dialogMinWidth - 36;
        var optionPanelMargins = configurable ? [8, 16, 28, 8] : [8, 18, 28, 14];
        var optionCheckboxMargins = configurable ? [8, 16, 8, 8] : [8, 18, 8, 14];
        var optionDropdownWidth = 54;
        var satPanel = editColumn.add('panel', undefined, uiText('saturationBoost'));
        satPanel.alignment = 'fill';
        satPanel.alignChildren = ['left', 'center'];
        satPanel.orientation = 'column';
        satPanel.preferredSize.width = optionPanelWidth;
        satPanel.margins = optionPanelMargins;
        satPanel.helpTip = uiText('saturationBoostHelp');

        var satGroup = satPanel.add('group');
        satGroup.orientation = 'row';
        satGroup.alignment = 'left';
        satGroup.alignChildren = ['left', 'center'];
        satGroup.margins = 0;
        satGroup.spacing = 8;
        var chkSatBoost = satGroup.add('checkbox', undefined, uiText('saturationAmount'));
        chkSatBoost.value = false;
        chkSatBoost.helpTip = uiText('saturationBoostHelp');
        var satDropdownGroup = satGroup.add('group');
        satDropdownGroup.orientation = 'row';
        satDropdownGroup.alignChildren = ['left', 'center'];
        satDropdownGroup.margins = [0, -4, 0, 0];
        var amounts = saturationBoostDropdownItems();
        if (sessionOptions) amounts.push(currentLocaleCode() === 'ja' ? '40%上げ' : '40% UP');
        var ddSat = satDropdownGroup.add('dropdownlist', undefined, amounts);
        ddSat.preferredSize.width = optionDropdownWidth + 30;
        ddSat.preferredSize.height = 20;
        ddSat.selection = 0; // デフォルトは 10%
        ddSat.helpTip = uiText('saturationAmountHelp');
        var satToggleTargets = [ddSat];
        var chkReduce, redrawSaturation;
        if (sessionOptions) {
            satPanel.spacing = 3;
            var sub = satPanel.add('group');
            sub.margins = [18,0,0,0];
            chkReduce = sub.add('checkbox', undefined, uiText('reduceChroma'));
            chkReduce.value = false;
            chkReduce.helpTip = uiText('reduceChromaHelp');
            satToggleTargets.push(chkReduce);
            redrawSaturation = addSaturationGraph(satPanel, chkSatBoost, ddSat, chkReduce);
            ddSat.onChange = chkReduce.onClick = redrawSaturation;
        }

        var boostPanel = editColumn.add('panel', undefined, uiText('kBoost'));
        boostPanel.alignment = 'fill';
        boostPanel.orientation = 'column';
        boostPanel.alignChildren = ['left', 'center'];
        boostPanel.preferredSize.width = optionPanelWidth;
        boostPanel.margins = optionCheckboxMargins;
        boostPanel.spacing = 2;
        var curves = configurable ? K_BOOST_SETTINGS : legacyBoostSettings();
        var chkGray = boostPanel.add('checkbox', undefined, uiText('grayBoost'));
        chkGray.value = false;
        chkGray.helpTip = uiText(modernBoost ? 'grayBoostHelp' : 'legacyGrayBoostHelp');
        if (modernBoost) addBoostGraph(boostPanel, chkGray, 0, curves);
        else addLegacyCurve(boostPanel, chkGray, false);

        var chkDark = boostPanel.add('checkbox', undefined, uiText('darkBoost'));
        chkDark.value = false;
        chkDark.helpTip = uiText(modernBoost ? 'darkBoostHelp' : 'legacyDarkBoostHelp');
        if (modernBoost) addBoostGraph(boostPanel, chkDark, 1, curves);
        else addLegacyCurve(boostPanel, chkDark, true);

        var chkRGBBlack = null, selectedCurves = null;
        if (modernBoost) {
            chkRGBBlack = boostPanel.add('checkbox', undefined, uiText('rgbBlack'));
            chkRGBBlack.value = false;
            selectedCurves = addBlackOptions(boostPanel, chkRGBBlack, curves, configurable);
        }

        function updateEnabled() {
            setControlsEnabled(satToggleTargets, chkSatBoost.value);
        }
        chkSatBoost.onClick = function () {
            updateEnabled();
            // Illustrator can report visible=false during a modal checkbox click.
            if (redrawSaturation) redrawSaturation();
        };

        function addOptionPanel(key) {
            var panel = editColumn.add('panel', undefined, uiText(key));
            panel.alignment = 'fill';
            panel.orientation = 'column';
            panel.alignChildren = ['left', 'center'];
            panel.preferredSize.width = optionPanelWidth;
            panel.margins = optionCheckboxMargins;
            panel.spacing = 2;
            return panel;
        }

        var targetPanel = addOptionPanel('targetOptions');
        if (modernBoost) targetPanel.helpTip = uiText('targetOptionsHelp');
        var chkIgnoreSwatches = targetPanel.add('checkbox', undefined, uiText(IwashiKitGCRBridge.supportsInkConversion() ? 'ignoreAllKinds' : 'ignoreSpecifiedSwatches'));
        chkIgnoreSwatches.alignment = ['left', 'center'];
        var ignoreLabel = chkIgnoreSwatches.text;
        chkIgnoreSwatches.preferredSize.width = 306;
        var ignoredTotal = 0;
        function updateIgnoredCount(count) {
            ignoredTotal = count;
            showSwatchCount(chkIgnoreSwatches, ignoreLabel, count);
            if (presetUI) presetUI.sync();
        }
        updateIgnoredCount(0);
        chkIgnoreSwatches.value = false;
        chkIgnoreSwatches.helpTip = uiText(IwashiKitGCRBridge.supportsInkConversion() ? 'inkSwatchHelp' : 'ignoreSpecifiedSwatchesHelp');

        var targetWarning = sessionOptions ? targetPanel.add('statictext', undefined, '') : null;
        var chkSkipGradients = targetPanel.add('checkbox', undefined, uiText('skipGradients'));
        chkSkipGradients.value = false;
        chkSkipGradients.helpTip = uiText(modernBoost ? 'skipGradientsHelp' : 'legacySkipGradientsHelp');

        var postPanel = addOptionPanel('postOptions');
        var extended = IwashiKitGCRBridge.supportsOutputOptions();
        function indentedRow() {
            var row = postPanel.add('group');
            row.orientation = 'row';
            row.alignChildren = ['left', 'center'];
            row.margins = [20, 0, 0, 0];
            row.spacing = 8;
            return row;
        }
        var chkFit, ddLow, ddHigh, chkSkipWhite;
        if (extended) {
            chkFit = postPanel.add('checkbox', undefined, uiText('fit'));
            chkFit.value = false;
            var fitRow = indentedRow();
            var ja = currentLocaleCode() === 'ja';
            var lows = [ja ? 'なし' : 'None'], highs = lows.slice(0);
            for (var n = 1; n <= 5; n++) {
                lows.push(n + (ja ? '%以下' : '% or less'));
                highs.push((100 - n) + (ja ? '%以上' : '% or more'));
            }
            ddLow = fitRow.add('dropdownlist', undefined, lows);
            ddHigh = fitRow.add('dropdownlist', undefined, highs);
            ddLow.preferredSize = [ja ? 100 : 118, 20];
            ddHigh.preferredSize = [ja ? 100 : 126, 20];
            ddLow.selection = 3;
            ddHigh.selection = 3;
            ddLow.enabled = ddHigh.enabled = false;
            chkFit.helpTip = ddLow.helpTip = ddHigh.helpTip = uiText('fitHelp');
            chkFit.onClick = function () { ddLow.enabled = ddHigh.enabled = chkFit.value; };
        }

        var stepGroup = postPanel.add('group');
        stepGroup.spacing = 8;
        stepGroup.alignChildren = ['left', 'center'];
        var chkStep = stepGroup.add('checkbox', undefined, uiText('rounding'));
        chkStep.value = false;
        var ddStep = stepGroup.add('dropdownlist', undefined, ['5%', '10%']);
        ddStep.preferredSize = [70, 20];
        ddStep.selection = 0;
        ddStep.enabled = false;
        stepGroup.helpTip = chkStep.helpTip = ddStep.helpTip = uiText('roundingHelp');
        if (extended) {
            chkSkipWhite = indentedRow().add('checkbox', undefined, uiText('skipWhite'));
            chkSkipWhite.value = true;
            chkSkipWhite.enabled = false;
            chkSkipWhite.helpTip = uiText('skipWhiteHelp');
        }
        chkStep.onClick = function () {
            ddStep.enabled = chkStep.value;
            if (extended) chkSkipWhite.enabled = chkStep.value;
        };

        var chkAvoidAutoBlackOverprint = postPanel.add('checkbox', undefined, uiText('avoidAutoBlackOverprint'));
        chkAvoidAutoBlackOverprint.alignment = ['left', 'center'];
        chkAvoidAutoBlackOverprint.value = false;
        chkAvoidAutoBlackOverprint.helpTip = uiText('avoidAutoBlackOverprintHelp');

        // ボタン
        var credit = leftColumn.add('statictext', undefined, 'Powered by IwashiKit');
        credit.alignment = 'center';
        setStaticTextMuted(credit);
        var chkPrevious;
        if (sessionOptions) {
            chkPrevious = leftColumn.add('checkbox', undefined, uiText('previous'));
            chkPrevious.alignment = 'center';
            chkPrevious.value = false;
            chkPrevious.enabled = hasPrevious;
            chkPrevious.helpTip = uiText('previousHelp');
        }
        var btnGroup = leftColumn.add('group');
        btnGroup.alignment = 'center';
        btnGroup.add('button', undefined, 'OK', {
            name: 'ok'
        });
        btnGroup.add('button', undefined, uiText('cancel'), {
            name: 'cancel'
        });

        var result = {
            ok: false,
            enableSaturationBoost: false,
            saturationBoostPct: 10,
            rgbBlack: false,
            grayBoost: false,
            darkBoost: false,
            step: 0,
            skipGradients: false,
            avoidAutoBlackOverprint: false,
            ignoredSwatches: []
        };

        var compactSize = null;
        var leftSize = null;
        var swatchPanel = null;
        var swatchCatalog = null;
        var swatchList = null;
        var expandedGap = 12;
        function rememberCompactSize() {
            if (presetUI) { presetUI.layout(); return; }
            if (compactSize) return;
            compactSize = [dlg.size.width, dlg.size.height];
            leftSize = [leftColumn.size.width, leftColumn.size.height];
            leftColumn.preferredSize = leftSize;
            leftColumn.minimumSize = leftSize;
            leftColumn.maximumSize = leftSize;
        }
        function ensureCatalog() {
            if (swatchCatalog) return;
            try { swatchCatalog = readSwatches(); }
            catch (error) { swatchCatalog = { entries: [], failures: 0, failed: true }; }
        }
        function updateSwatchPanel() {
            if (presetUI) { presetUI.layout(); return; }
            rememberCompactSize();
            var expanded = chkIgnoreSwatches.value;
            var listWidth = Math.round((compactSize[0] - expandedGap - 20) * 1.5);
            var panelWidth = listWidth + 20;
            var position = [dlg.location.x, dlg.location.y];
            var firstList = expanded && !swatchPanel;
            if (firstList) {
                ensureCatalog();
                swatchPanel = dlg.add('panel', undefined, uiText('ignoredSwatchList'));
                swatchPanel.visible = false;
                swatchPanel.alignment = ['left', 'top'];
                swatchList = createIgnoredSwatchList(swatchPanel, swatchCatalog, panelWidth, leftSize[1]);
                if (swatchList) swatchList.onIgnoredCount = updateIgnoredCount;
            }
            if (swatchList) swatchList.setCheckInputEnabled(expanded);
            if (swatchPanel) {
                var panelSize = expanded ? [panelWidth, leftSize[1]] : [0, 0];
                swatchPanel.visible = expanded;
                swatchPanel.minimumSize = [0, 0];
                swatchPanel.maximumSize = panelSize;
                swatchPanel.preferredSize = panelSize;
                swatchPanel.minimumSize = panelSize;
            }
            var size = [expanded ? compactSize[0] + expandedGap + panelWidth : compactSize[0], compactSize[1]];
            dlg.spacing = expanded ? expandedGap : 0;
            dlg.minimumSize = [0, 0];
            dlg.maximumSize = size;
            dlg.minimumSize = size;
            dlg.preferredSize = size;
            dlg.layout.layout(true);
            dlg.size = size;
            dlg.layout.resize();
            // Illustrator 31 can leave subitem images blank on the first layout.
            if (firstList && swatchList) {
                swatchPanel.visible = false;
                swatchPanel.visible = true;
                dlg.update();
                dlg.layout.layout(true);
                dlg.layout.resize();
            }
            dlg.location = position;
        }
        // Only the flags, dropdown indices and exact swatch identities cross
        // documents. Never reuse a catalog key from an earlier conversion.
        var checks, menus, beforePrevious;
        function dialogState(draft, optionsOnly) {
            var flags = '', indices = '', i;
            for (i = 0; i < checks.length; i++) flags += checks[i].value ? '1' : '0';
            for (i = 0; i < menus.length; i++) indices += String(menus[i].selection.index);
            var fields = ['v1', flags, indices];
            if (!optionsOnly && (draft || chkIgnoreSwatches.value) && swatchCatalog) {
                for (i = 0; i < swatchCatalog.entries.length; i++) {
                    var entry = swatchCatalog.entries[i];
                    if (!entry.ignored) continue;
                    // A local draft can keep hidden checks and duplicate names by catalog key.
                    if (draft) draft['#' + entry.key] = true;
                    else fields.push(entry.kind + ':' + encodeURIComponent(entry.name));
                }
            }
            return fields.join('|');
        }
        function loadState(value, draft) {
            var fields = value.split('|'), flags = fields[1], indices = fields[2], i;
            if (fields[0] !== 'v1' || !/^[01]{12}$/.test(flags) || !/^[0-3][0-5][0-5][01]$/.test(indices))
                throw Error('Invalid dialog settings');
            var saved = [];
            for (i = 3; i < fields.length; ++i) {
                var parts = /^(global|spot|gradient|registration):(.*)$/.exec(fields[i]);
                if (!parts) throw Error('Invalid swatch');
                saved.push('#' + parts[1] + ':' + decodeURIComponent(parts[2]));
            }
            for (i = 0; i < checks.length; ++i) checks[i].value = flags.charAt(i) === '1';
            for (i = 0; i < menus.length; ++i) menus[i].selection = Number(indices.charAt(i));
            chkSatBoost.onClick();
            chkGray.onClick();
            chkDark.onClick();
            chkRGBBlack.onClick();
            chkFit.onClick();
            chkStep.onClick();
            if (chkIgnoreSwatches.value || saved.length) ensureCatalog();
            var matches = draft || {}, byName = {}, missing = 0;
            if (saved.length && swatchCatalog && !swatchCatalog.failed && !swatchCatalog.failures) {
                for (i = 0; i < swatchCatalog.entries.length; ++i) {
                    var entry = swatchCatalog.entries[i], id = '#' + entry.kind + ':' + entry.name;
                    byName[id] = byName.hasOwnProperty(id) ? null : entry;
                }
            }
            for (i = 0; i < saved.length; ++i) {
                var match = byName[saved[i]];
                if (match) matches['#' + match.key] = true;
                else ++missing;
            }
            if (swatchList) swatchList.loadIgnored(matches);
            else if (swatchCatalog) {
                var total = 0;
                for (i=0; i<swatchCatalog.entries.length; ++i) {
                    var sw = swatchCatalog.entries[i];
                    sw.ignored = !!matches['#' + sw.key];
                    if (sw.ignored) ++total;
                }
                updateIgnoredCount(total);
            }
            if (missing) alert(uiFormat('previousMissing', {count:missing}), 'IwashiKit GCR');
        }
        function createPresetUI() {
            var storage, items = [], busy = false, opened = false;
            var defaultState = dialogState(), base = -1, missing = [], expected = [];
            var cached = {}, recorded = {}, width = 336, firstList = true;
            var head = presetHeader, summary = presetSummary;
            try {
                storage = presetStorage();
                items = storage.items;
            } catch (readError) {
                if (typeof Folder !== 'undefined') alert(uiText('presetReadError'), 'IwashiKit GCR');
            }
            function fixSize(control, w, h) {
                control.minimumSize = [0,0];
                control.maximumSize = [w,h];
                control.preferredSize = [w,h];
                control.minimumSize = [w,h];
            }
            function visible(control, on) {
                control.minimumSize = [0,0];
                control.maximumSize = on ? [10000,10000] : [0,0];
                control.preferredSize = on ? [-1,-1] : [0,0];
                control.visible = on;
            }
            function row(parent, gap) {
                var r = parent.add('group');
                r.orientation = 'row';
                r.alignChildren = ['left','center'];
                r.spacing = gap;
                r.margins = 0;
                return r;
            }
            function hasWarning() {
                return chkIgnoreSwatches.value && missing.length > 0;
            }
            function warningNames() {
                return items[base].name + ' / ' + uiText('presetWarningHelp') + '\n' + missing.join(ja ? '、' : ', ');
            }
            function warning(text, w) {
                text.alignment = 'left';
                // A fixed pale field keeps the red message legible across UI brightnesses.
                try {
                    var g = text.graphics;
                    var ink = g.newPen(g.PenType.SOLID_COLOR, [0.64,0.04,0.07,1], 1);
                    var bg = g.newBrush(g.BrushType.SOLID_COLOR, [1,0.91,0.90,1]);
                    text.onDraw = function () {
                        if (!text.text) return;
                        g.newPath(); g.rectPath(0,0,w,21); g.fillPath(bg);
                        g.drawString(text.text, ink, 5, 2, g.font);
                    };
                } catch (e) { /* Native label still includes the warning sign. */ }
                return function () {
                    var on = hasWarning();
                    text.text = on ? '!  ' + uiFormat('presetMissing', {count:missing.length}) : '';
                    text.helpTip = on ? warningNames() : '';
                    fixSize(text, on ? w : 0, on ? 21 : 0);
                    text.visible = on;
                };
            }
            head.spacing = 8;
            // Reserve room for the dropdown arrow after the longer Japanese default.
            var barGap = ja ? 3 : 5;
            var bar = row(head, barGap);
            var caption = bar.add('statictext', undefined, uiText('preset'));
            var indicator = bar.add('statictext',undefined,'!');
            function headerWarning() {
                var on = hasWarning();
                indicator.visible = on;
                indicator.helpTip = on ? uiFormat('presetMissing',{count:missing.length}) + '\n' + warningNames() : '';
                fixSize(indicator,on ? 18 : 0,on ? 18 : 0);
                fixSize(select, width - labelWidth - 2 * buttonWidth - 4 * barGap - (on ? 18 : 0),24);
            }
            var graphics = indicator.graphics;
            var red = graphics.newBrush(graphics.BrushType.SOLID_COLOR,[0.80,0.10,0.08,1]);
            var border = graphics.newPen(graphics.PenType.SOLID_COLOR,[1,0.97,0.93,1],1);
            var mark = graphics.newPen(graphics.PenType.SOLID_COLOR,[1,1,1,1],2);
            indicator.onDraw = function () {
                graphics.newPath();
                graphics.moveTo(9,0.5); graphics.lineTo(17.5,16.5); graphics.lineTo(0.5,16.5);
                graphics.closePath(); graphics.fillPath(red); graphics.strokePath(border);
                graphics.newPath();
                graphics.moveTo(9,6); graphics.lineTo(9,11);
                graphics.moveTo(9,12.5); graphics.lineTo(9,14.5);
                graphics.strokePath(mark);
            };
            var select = bar.add('dropdownlist', undefined, [uiText('presetDefault'),uiText('presetCustom')]);
            var save = bar.add('button', undefined, uiText('presetSave'));
            var erase = bar.add('button', undefined, uiText('presetDelete'));
            var labelWidth = ja ? 70 : 53, buttonWidth = ja ? 56 : 66;
            caption.preferredSize.width = labelWidth;
            fixSize(save,buttonWidth,24);
            fixSize(erase,buttonWidth,24);
            save.enabled = !!storage;
            var detailRow = row(head, 6);
            var line = detailRow.add('panel');
            fixSize(line, 95, 1);
            var toggle = detailRow.add('button', undefined, uiText('presetOpen'));
            fixSize(toggle,width - 202,24);
            // Keep native button events and keyboard focus. Only draw an outline
            // so that opening or closing the details never paints a solid highlight.
            function outlineButton(button) {
                var g = button.graphics, dark = false;
                try { dark = app.preferences.getRealPreference('uiBrightness') <= 0.5; }
                catch (noPreference) { /* Use the light UI colors. */ }
                var fg = dark ? [0.90,0.90,0.90,1] : [0.32,0.32,0.32,1];
                var normal = g.newPen(g.PenType.SOLID_COLOR,fg,1);
                var focus = g.newPen(g.PenType.SOLID_COLOR,fg,1.7);
                button.onDraw = function () {
                    var w = button.size.width, h = button.size.height, cy = h/2;
                    var r = cy-1, x = w-cy;
                    g.newPath(); g.moveTo(cy,1); g.lineTo(x,1);
                    for (var side=0; side<2; ++side) {
                        for (var j=1; j<=20; ++j) {
                            var a = (side-0.5+j/20)*Math.PI;
                            g.lineTo(x+r*Math.cos(a),cy+r*Math.sin(a));
                        }
                        x = cy;
                        if (!side) g.lineTo(x,h-1);
                    }
                    g.closePath();
                    g.strokePath(button.active ? focus : normal);
                    var size = g.measureString(button.text,g.font);
                    g.drawString(button.text,normal,Math.round((w-size.width)/2),Math.round((h-size.height)/2),g.font);
                };
            }
            outlineButton(toggle);
            fixSize(detailRow.add('panel'), 95, 1);
            var labels = [], summaryWarning;
            function section(title, count) {
                var p = summary.add('panel', undefined, uiText(title));
                p.orientation = 'column'; p.alignChildren = ['left','center'];
                p.margins = [9,17,8,7]; p.spacing = 0;
                p.preferredSize.width = width;
                var rows = [];
                for (var i = 0; i < count; ++i) {
                    rows.push(p.add('statictext', undefined, ''));
                    if (title === 'targetOptions' && i === 0)
                        summaryWarning = warning(p.add('statictext', undefined, ''),width-20);
                }
                labels.push(rows);
            }
            section('saturationBoost',2);
            section('kBoost',4);
            section('targetOptions',2);
            section('postOptions',4);
            var detailWarning = warning(targetWarning,width-20);
            function showRows(index, values) {
                var rows = labels[index];
                if (!values.length) values.push(uiText('presetNone'));
                for (var i = 0; i < rows.length; ++i) {
                    var label = rows[i], text = values[i] || '';
                    label.text = text;
                    label.helpTip = text && label.graphics.measureString(text).width > width-20 ? text : '';
                    fixSize(label, text ? width-20 : 0, text ? 20 : 0);
                    label.visible = !!text;
                }
            }
            function showSummary() {
                var main = '•  ', sub = '　　•  ', a = [], b = [], c = [], d = [];
                if (chkSatBoost.value) {
                    a.push(main + uiFormat('presetSat',{amount:readDropdownInt(ddSat,10)}));
                    if (chkReduce.value) a.push(sub + chkReduce.text);
                }
                if (chkGray.value) b.push(main + chkGray.text);
                if (chkDark.value) b.push(main + chkDark.text);
                if (chkRGBBlack.value) {
                    b.push(main + chkRGBBlack.text);
                    if (checks[5].value) b.push(sub + checks[5].text);
                }
                if (chkIgnoreSwatches.value && ignoredTotal > 0) c.push(main + chkIgnoreSwatches.text);
                else if (hasWarning()) c.push(main + ignoreLabel);
                if (chkSkipGradients.value) c.push(main + chkSkipGradients.text);
                if (chkFit.value) {
                    var limits = [], lo = ddLow.selection.index, hi = ddHigh.selection.index;
                    if (lo) limits.push(uiFormat('presetLow',{amount:lo}));
                    if (hi) limits.push(uiFormat('presetHigh',{amount:100-hi}));
                    d.push(main + (limits.length ? uiFormat('presetBounds',{bounds:limits.join(ja ? '、' : ', ')}) : uiText('presetNoBounds')));
                }
                if (chkStep.value) {
                    d.push(main + uiFormat('presetStep',{amount:readDropdownInt(ddStep,5)}));
                    if (chkSkipWhite.value) d.push(sub + chkSkipWhite.text);
                }
                if (chkAvoidAutoBlackOverprint.value) d.push(main + chkAvoidAutoBlackOverprint.text);
                showRows(0,a); showRows(1,b); showRows(2,c); showRows(3,d);
            }
            function layout() {
                var position = dlg.visible ? [dlg.location.x,dlg.location.y] : null;
                toggle.text = uiText(opened ? 'presetClose' : 'presetOpen');
                // Showing a ScriptUI container can make its hidden children visible again.
                visible(summary,!opened);
                visible(editColumn,opened);
                headerWarning(); detailWarning(); summaryWarning();
                if (!opened) showSummary();
                if (swatchPanel) visible(swatchPanel,false);
                dlg.spacing = 0;
                visible(leftColumn,true);
                leftColumn.preferredSize.width = width;
                dlg.minimumSize = [0,0]; dlg.maximumSize = [10000,10000];
                dlg.preferredSize = [-1,-1];
                dlg.layout.layout(true);
                var w = Math.max(width,leftColumn.size.width), h = leftColumn.size.height;
                var show = opened && chkIgnoreSwatches.value;
                fixSize(leftColumn,w,h);
                if (show) {
                    ensureCatalog();
                    var listWidth = Math.round(w * 1.5);
                    if (!swatchPanel) {
                        swatchPanel = dlg.add('panel', undefined, uiText('ignoredSwatchList'));
                        // Bind the subitem images before ScriptUI first displays this list.
                        swatchPanel.visible = false;
                        swatchPanel.alignment = ['left','top'];
                        swatchList = createIgnoredSwatchList(swatchPanel, swatchCatalog, listWidth+20, h);
                        if (swatchList) swatchList.onIgnoredCount = updateIgnoredCount;
                    }
                    dlg.spacing = expandedGap;
                    fixSize(swatchPanel,listWidth+20,h);
                    if (swatchList) fixSize(swatchList,listWidth,h - 34 - (swatchCatalog.failures ? 40 : 0));
                    swatchPanel.visible = true;
                }
                if (swatchList) swatchList.setCheckInputEnabled(show);
                dlg.layout.layout(true);
                dlg.layout.resize();
                // Illustrator 31 can leave subitem images blank on the first layout.
                if (show && swatchList && firstList) {
                    firstList = false;
                    swatchPanel.visible = false;
                    swatchPanel.visible = true;
                    dlg.update();
                    layout();
                    return;
                }
                if (position) {
                    try {
                        var screens = $.screens;
                        for (var i=0; i<screens.length; ++i) {
                            var r=screens[i];
                            if (position[0]>=r.left && position[0]<r.right && position[1]>=r.top && position[1]<r.bottom) {
                                position[0]=Math.max(r.left, Math.min(position[0], r.right-dlg.size.width-12));
                                position[1]=Math.max(r.top+32, Math.min(position[1], r.bottom-dlg.size.height-16));
                                break;
                            }
                        }
                    } catch (e) {}
                    dlg.location = position;
                }
            }
            function rebuild() {
                busy = true;
                try {
                    select.removeAll();
                    select.add('item',uiText('presetDefault'));
                    for (var i=0; i<items.length; ++i) {
                        var name = items[i].name;
                        if (isGCRDefaultName(name)) name = uiText('presetSavedPrefix') + name;
                        select.add('item',name);
                    }
                    select.add('item',uiText('presetCustom'));
                } finally { busy = false; }
            }
            function definitions(ids, fresh) {
                if (!ids.length) return {};
                ensureCatalog();
                var todo = [], i;
                for (i=0; i<ids.length; ++i) if (fresh || !recorded[ids[i]]) todo.push(ids[i]);
                if (todo.length) {
                    var data = presetDefinitions(app.activeDocument, swatchCatalog, todo);
                    for (i=0; i<todo.length; ++i) {
                        cached[todo[i]] = data[todo[i]];
                        recorded[todo[i]] = true;
                    }
                }
                return cached;
            }
            function capture(name, fresh) {
                var state = dialogState();
                return presetFromDialog(name, state, definitions(state.split('|').slice(3),fresh));
            }
            function syncName() {
                if (busy) return;
                var count = chkIgnoreSwatches.value ? ignoredTotal : 0;
                var index = -2, key = presetOptionsKey(dialogState(null,true), count);
                if (!hasWarning()) {
                    var selected, initial = key === presetOptionsKey(defaultState, 0);
                    if (initial) index = -1;
                    for (var j=-1; j<items.length; ++j) {
                        var k = j<0 ? base : j;
                        if (k<0 || k>=items.length || (j>=0 && (j===base || initial))) continue;
                        if (items[k].inks.length!==count || key!==presetOptionsKey(items[k].state, count)) continue;
                        if (!selected) selected = capture('',false);
                        if (selected && selected.inks.join('|')===items[k].inks.join('|')) { index=k; break; }
                    }
                }
                busy=true;
                try {
                    var pick = index===-2 ? items.length+1 : index+1;
                    if (!select.selection || select.selection.index!==pick) select.selection=pick;
                    select.helpTip = index===-1 ? uiText('presetDefaultHelp') : select.selection.text;
                    if (hasWarning()) select.helpTip = items[base].name + ' (' + select.helpTip + ')';
                    erase.enabled = !!storage && (index>=0 || (hasWarning() && base>=0));
                    erase.helpTip = erase.enabled ? items[hasWarning() ? base : index].name : '';
                } finally { busy=false; }
            }
            function restore(state, local, context) {
                busy = true;
                try {
                    base = context.base; missing = context.missing; expected = context.matched;
                    loadState(state,local);
                } finally { busy = false; }
                syncName(); layout();
            }
            function choose(index) {
                var state = defaultState, result = {base:index,missing:[],matched:[]};
                if (index>=0) {
                    var p = items[index], ids = [];
                    for (var i=0; i<p.inks.length; ++i) ids.push(p.inks[i].split('=')[0]);
                    result = matchPreset(p,definitions(ids,true));
                    result.base = index;
                    state = result.state;
                }
                chkPrevious.value = false;
                beforePrevious = null;
                restore(state,null,result);
            }
            function previous() {
                if (chkPrevious.value) {
                    var prior = {ignored:{}, base:base, missing:missing, matched:expected};
                    prior.state = dialogState(prior.ignored);
                    var state = IwashiKitGCRBridge.loadDialog();
                    beforePrevious = prior;
                    restore(state,null,{base:-1,missing:[],matched:[]});
                } else if (beforePrevious) {
                    restore(beforePrevious.state,beforePrevious.ignored,beforePrevious);
                    beforePrevious = null;
                }
            }
            function commit(next) {
                try { storage.save(next); }
                catch (e) { alert(uiText('presetWriteError'),'IwashiKit GCR'); return false; }
                items=next;
                rebuild();
                return true;
            }
            function presetEditor(removing, current) {
                var editor = new Window('dialog',uiText(removing ? 'presetDeleteTitle' : 'presetTitle'));
                editor.orientation = 'column';
                editor.alignChildren = 'fill';
                var field, msg, name, at;
                if (!removing) {
                    editor.add('statictext',undefined,uiText('presetName'));
                    field = editor.add('edittext',undefined,current ? current.name : '');
                    field.preferredSize.width = 340;
                }
                msg = editor.add('statictext',undefined,'',{multiline:true});
                msg.preferredSize = [340,40];
                var buttons = row(editor,8);
                buttons.alignment = 'center';
                var action = buttons.add('button',undefined,uiText(removing ? 'presetDeleteOK' : 'presetSaveOK'));
                var cancel = buttons.add('button',undefined,uiText('cancel'));
                var answer = null;
                function validate() {
                    name = field.text.replace(/^\s+|\s+$/g,'');
                    at = items.length;
                    for (var i=0; i<items.length; ++i) if (items[i].name===name) { at=i; break; }
                    action.enabled = validPresetName(name, at < items.length);
                    action.text = uiText(at<items.length ? 'presetOverwriteOK' : 'presetSaveOK');
                    msg.text = '';
                    if (name && !action.enabled) msg.text = uiText('presetInvalid');
                    else if (at<items.length) msg.text = uiText('presetOverwrite');
                }
                if (removing) {
                    msg.text = uiText('presetDeleteConfirm').split('{name}').join(current.name);
                } else {
                    field.onChanging = validate;
                    validate();
                    field.active = true;
                }
                // Illustrator can return 1 for Cancel when it is the default.
                // Record the button choice and only commit after the dialog closes.
                action.onClick = function () {
                    if (removing) answer = true;
                    else {
                        validate();
                        if (!action.enabled) return;
                        answer = {name:name,index:at};
                    }
                    editor.close(1);
                };
                cancel.onClick = function () {
                    answer = null;
                    editor.close(2);
                };
                editor.defaultElement = removing ? cancel : action;
                editor.cancelElement = cancel;
                editor.show();
                return answer;
            }
            function savePreset() {
                var input = presetEditor(false,items[select.selection.index-1]);
                if (!input) return;
                var p = capture(input.name,true);
                if (!p) { alert(uiText('presetUnknown')); return; }
                var next = items.slice(0);
                next[input.index] = p;
                if (commit(next)) choose(input.index);
            }
            function deletePreset() {
                var index = hasWarning() ? base : select.selection.index-1, p = items[index];
                if (!p || !presetEditor(true,p)) return;
                var next = items.slice(0);
                next.splice(index,1);
                if (commit(next)) choose(-1);
            }
            function verify() {
                if (!expected.length || !chkIgnoreSwatches.value) return true;
                var ids = dialogState().split('|').slice(3);
                var defs = definitions(ids,true), selected = {};
                for (var i=0; i<ids.length; ++i) selected[ids[i]]=true;
                for (i=0; i<expected.length; ++i) {
                    var pair=expected[i].split('=');
                    if (selected[pair[0]] && defs[pair[0]]!==pair[1]) return false;
                }
                return true;
            }
            function watch(control, event) {
                var fn = control[event];
                control[event] = function () {
                    if (fn) fn.call(control);
                    if (!busy) syncName();
                };
            }
            for (var i=0; i<checks.length; ++i) watch(checks[i],'onClick');
            for (i=0; i<menus.length; ++i) watch(menus[i],'onChange');
            if (items.length) rebuild();
            select.onChange = function () {
                if (busy || !select.selection) return;
                var idx = select.selection.index-1;
                if (idx>=items.length) { syncName(); return; }
                choose(idx);
            };
            save.onClick = savePreset;
            erase.onClick = deletePreset;
            toggle.onClick = function () { opened=!opened; layout(); };
            syncName();
            return {layout:layout, sync:syncName, previous:previous, verify:verify};
        }
        chkIgnoreSwatches.onClick = updateSwatchPanel;
        if (sessionOptions) {
            checks = [chkSatBoost, chkReduce, chkGray, chkDark, chkRGBBlack, selectedCurves.widerCheck,
                chkIgnoreSwatches, chkSkipGradients, chkFit, chkStep, chkSkipWhite, chkAvoidAutoBlackOverprint];
            menus = [ddSat, ddLow, ddHigh, ddStep];
            presetUI = createPresetUI();
            chkPrevious.onClick = function () {
                try { presetUI.previous(); }
                catch (err) {
                    chkPrevious.value = false;
                    alert(uiText('previousFailed'), 'IwashiKit GCR');
                }
            };
        }
        dlg.onShow = rememberCompactSize;
        dlg.onDeactivate = function () { if (swatchList) swatchList.cancelPendingCheck(); };
        dlg.onClose = function () { if (swatchList) swatchList.setCheckInputEnabled(false); };
        updateEnabled();
        if (presetUI) presetUI.layout();
        else dlg.layout.layout(true);

        var ret;
        try { ret = dlg.show(); }
        finally { if (swatchList) swatchList.setCheckInputEnabled(false); }
        if (ret !== 1) {
            return result; // ok=false のまま返す
        }

        if (presetUI && !presetUI.verify()) {
            alert(uiText('presetChanged'), 'IwashiKit GCR');
            return result;
        }
        result.ok = true;
        result.enableSaturationBoost = chkSatBoost.value;
        result.saturationBoostPct = readDropdownInt(ddSat, result.saturationBoostPct);
        result.rgbBlack = chkRGBBlack ? chkRGBBlack.value : false;
        result.grayBoost = chkGray.value;
        result.darkBoost = chkDark.value;
        if (configurable && (result.grayBoost || result.darkBoost || result.rgbBlack))
            result.kBoostSettings = selectedCurves();
        result.step = chkStep.value ? readDropdownInt(ddStep, 5) : 0;
        if (extended) {
            result.fitLow = chkFit.value ? readDropdownInt(ddLow, 0) : 0;
            result.fitHigh = chkFit.value ? readDropdownInt(ddHigh, 0) : 0;
            result.skipWhite = chkStep.value && chkSkipWhite.value;
        }
        result.skipGradients = chkSkipGradients.value;
        result.avoidAutoBlackOverprint = chkAvoidAutoBlackOverprint.value;
        if (chkReduce) result.reduceLowChroma = chkSatBoost.value && chkReduce.value;
        if (sessionOptions) result.dialogState = dialogState();
        if (chkIgnoreSwatches.value && swatchCatalog) {
            for (var si = 0; si < swatchCatalog.entries.length; si++) {
                var swatch = swatchCatalog.entries[si];
                if (swatch.ignored) result.ignoredSwatches.push({
                    key: swatch.key, kind: swatch.kind, name: swatch.name,
                    previewKind: swatch.previewKind, preview: swatch.preview
                });
            }
        }
        return result;
    }


    // Preset data is independent of the AIP session and its temporary catalog keys.
    function presetSwatchID(kind, name) {
        if (typeof name !== 'string' || !name.length) throw Error('Swatch name');
        return kind + ':' + encodeURIComponent(name);
    }

    // ExtendScript can round even toPrecision(17). Split the exact binary value
    // into two small integers and a power of two, all lossless in decimal text.
    function presetNumber(n) {
        if (typeof n !== 'number' || !isFinite(n) || Math.abs(n) > 65536) throw Error('Color component');
        var m = Math.abs(n), shift = 0;
        while (m !== Math.floor(m)) { m *= 2; ++shift; }
        var high = Math.floor(m / 4294967296);
        return (n < 0 ? '-' : '') + high + '.' + (m - high * 4294967296) + 'p' + shift;
    }

    function presetInkKind(spot) {
        var model = spot.colorType;
        if (model === ColorModel.REGISTRATION) return 'registration';
        if (model === ColorModel.SPOT) return 'spot';
        if (model === ColorModel.PROCESS) return 'global';
        throw Error('Ink type');
    }

    function presetComponents(space, values) {
        var count = 3;
        if (space === 'cmyk') count = 4;
        else if (space === 'gray') count = 1;
        if (!values || values.length !== count) throw Error('Color components');
        var out = [space];
        for (var i = 0; i < count; ++i) out.push(presetNumber(values[i]));
        return out.join(',');
    }

    function presetInk(spot) {
        // spot.color can return converted CMYK even when the source is Lab.
        var k = spot.spotKind, space;
        if (k === SpotColorKind.SPOTCMYK) space = 'cmyk';
        else if (k === SpotColorKind.SPOTRGB) space = 'rgb';
        else if (k === SpotColorKind.SPOTLAB) space = 'lab';
        else throw Error('Ink space');
        return presetComponents(space, spot.getInternalColor());
    }

    function presetStopColor(c) {
        switch (String(c.typename)) {
            case 'CMYKColor': return presetComponents('cmyk', [c.cyan, c.magenta, c.yellow, c.black]);
            case 'RGBColor': return presetComponents('rgb', [c.red, c.green, c.blue]);
            case 'GrayColor': return presetComponents('gray', [c.gray]);
            case 'LabColor': return presetComponents('lab', [c.l, c.a, c.b]);
            case 'SpotColor':
                var ink = c.spot;
                return presetSwatchID(presetInkKind(ink), ink.name) + ',' + presetNumber(c.tint) + ',' + presetInk(ink);
        }
        throw Error('Gradient color');
    }

    function presetGradient(g) {
        var stops = g.gradientStops, count = stops.length, type = g.type;
        if (count < 2 || (type !== GradientType.LINEAR && type !== GradientType.RADIAL)) throw Error('Gradient');
        var out = [type === GradientType.LINEAR ? 'linear' : 'radial', count];
        for (var i = 0; i < count; ++i) {
            var stop = stops[i];
            out.push([presetNumber(stop.rampPoint), presetNumber(stop.midPoint),
                presetNumber(stop.opacity), presetStopColor(stop.color)].join(','));
        }
        return out.join(';');
    }

    function transientPresetRead(error) {
        return !!error && (error.number === 1346458189 || /\b1346458189\b/.test(String(error)));
    }

    // Only join an unambiguous DOM definition to an unambiguous current AIP row.
    // Spot tints share their parent ink in the existing exclusion list.
    function presetDefinitions(doc, catalog, ids) {
        var result = {}, requested = {}, counts = {}, gradients = false, inks = false;
        if (!ids.length || !catalog || catalog.failed || catalog.failures) return result;
        var i, entry, id, inkNames = {};
        for (i = 0; i < ids.length; ++i) {
            requested[ids[i]] = true;
            if (ids[i].indexOf('gradient:') === 0) gradients = true;
            else {
                inks = true;
                inkNames['#' + ids[i].substring(ids[i].indexOf(':')+1)] = true;
            }
        }
        try {
            for (i = 0; i < catalog.entries.length; ++i) {
                entry = catalog.entries[i];
                id = presetSwatchID(entry.kind, entry.name);
                if (requested[id]) counts[id] = (counts[id] || 0) + 1;
            }
        } catch (invalidCatalog) { return {}; }

        // Illustrator can reject even the second read of spots[i].name after
        // reopening a file. Keep the two collections independent. Only in that
        // case, verify the parent ink through its own named swatch instead.
        var recoverInks = false;
        function scan(swatches, retried) {
            var seen = {};
            function record(key, obj, gradient) {
                if (!requested[key] || counts[key] !== 1) return;
                if (seen[key]) { delete result[key]; return; }
                seen[key] = true;
                try { result[key] = gradient ? presetGradient(obj) : presetInk(obj); }
                catch (unavailable) {
                    if (!retried && transientPresetRead(unavailable)) throw unavailable;
                    // Never match on name alone.
                }
            }
            try {
                var items = swatches ? doc.swatches : doc.spots, n = items.length;
                for (var j = 0; j < n; ++j) {
                    var item = items[j], name = item.name;
                    if (!name) continue;
                    var encoded = encodeURIComponent(name);
                    if (!swatches) {
                        if (inkNames['#' + encoded]) record(presetInkKind(item) + ':' + encoded, item, false);
                        continue;
                    }
                    var key = 'gradient:' + encoded, ink = recoverInks && inkNames['#' + encoded];
                    if (!requested[key] && !ink) continue;
                    var color = item.color;
                    if (color.typename === 'GradientColor') record(key, color.gradient, true);
                    else if (ink && color.typename === 'SpotColor') {
                        var parent = color.spot;
                        if (parent.name === name) record(presetInkKind(parent) + ':' + encoded, parent, false);
                    }
                }
            } catch (incomplete) {
                // An incomplete enumeration cannot rule out duplicate names.
                for (var k in seen) if (seen.hasOwnProperty(k)) delete result[k];
                if (!transientPresetRead(incomplete)) return;
                if (!retried) return scan(swatches, true);
                if (!swatches) recoverInks = true;
            }
        }
        if (inks) scan(false, false);
        if (gradients || recoverInks) scan(true, false);
        return result;
    }

    function presetOptionsKey(state, ignoredCount) {
        // Ignore inactive controls when matching a name. Keep their values in the file.
        var p = state.split('|'), f = p[1].split(''), m = p[2].split('');
        if (f[0] === '0') f[1] = m[0] = '0';
        if (f[4] === '0') f[5] = '0';
        if (ignoredCount === 0) f[6] = '0';
        if (f[8] === '0') m[1] = m[2] = '0';
        if (f[9] === '0') f[10] = m[3] = '0';
        return f.join('') + '/' + m.join('');
    }

    function presetFromDialog(name, state, definitions) {
        var fields = state.split('|'), inks = [], seen = {};
        for (var i = 3; i < fields.length; ++i) {
            var id = fields[i];
            if (!definitions[id] || seen[id]) return null;
            seen[id] = true;
            inks.push(id + '=' + definitions[id]);
        }
        return { name:name, state:fields.slice(0, 3).join('|'), inks:inks.sort() };
    }

    function matchPreset(preset, definitions) {
        var state = preset.state, missing = [], matched = [];
        for (var i = 0; i < preset.inks.length; ++i) {
            var pair = preset.inks[i].split('='), id = pair[0];
            if (definitions[id] && definitions[id] === pair[1]) {
                state += '|' + id;
                matched.push(preset.inks[i]);
            } else missing.push(decodeURIComponent(id.substring(id.indexOf(':') + 1)));
        }
        return { state:state, missing:missing, matched:matched };
    }

    function isGCRDefaultName(name) {
        return /^(GCR変換初期設定|GCR Defaults)$/i.test(name);
    }

    // A saved preset may predate the new built-in label. Keep the original
    // name on disk and distinguish it from the built-in item in the menu.
    function validPresetName(name, existing) {
        return name.length > 0 && name.length <= 40 && !/[\x00-\x1f\x7f\u2028\u2029]/.test(name) &&
            (existing || !isGCRDefaultName(name)) &&
            !/^(初期設定|カスタム|前回設定|Default|Custom|Previous settings|-)$/i.test(name);
    }

    // Tab-separated, URI-escaped names. No eval or optional JSON dependency.
    function serializePresets(items) {
        var lines = ['IwashiKit-GCR-1'];
        for (var i = 0; i < items.length; ++i) {
            var p = items[i];
            lines.push([encodeURIComponent(p.name), p.state].concat(p.inks).join('\t'));
        }
        return lines.join('\n') + '\n';
    }

    function parsePresets(text) {
        var lines = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n'), items = [], names = {};
        if (lines.shift() !== 'IwashiKit-GCR-1' || lines.pop() !== '') throw Error('Preset file');
        for (var i = 0; i < lines.length; ++i) {
            var fields = lines[i].split('\t'), name = decodeURIComponent(fields[0]), state = fields[1];
            if (!validPresetName(name, true) || names['#' + name] ||
                !/^v1\|[01]{12}\|[0-3][0-5][0-5][01]$/.test(state)) throw Error('Preset');
            names['#' + name] = true;
            var inks = fields.slice(2), seen = {};
            for (var j = 0; j < inks.length; ++j) {
                var pair = inks[j].split('='), id = pair[0], parts = id.split(':');
                if (state.charAt(9) !== '1' || pair.length !== 2 || !pair[1] || seen[id] ||
                    parts.length !== 2 || !/^(spot|global|registration|gradient)$/.test(parts[0]) ||
                    presetSwatchID(parts[0], decodeURIComponent(parts[1])) !== id ||
                    /[\x00-\x1f|]/.test(pair[1])) throw Error('Preset swatch');
                seen[id] = true;
            }
            items.push({name:name, state:state, inks:inks.sort()});
        }
        return items;
    }

    function presetStorage() {
        var folder = new Folder(Folder.userData.fsName + '/IwashiKit');
        var base = folder.fsName + '/CMYKto100GCRConverter.presets';
        var limit = 4 * 1024 * 1024;
        function read(file) {
            if (file.length > limit || !file.open('r')) throw Error('Read presets');
            try {
                file.encoding = 'UTF-8';
                var text = file.read();
                if (file.error || !text.length) throw Error('Read presets');
                return text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
            } finally { file.close(); }
        }
        function current() {
            var file = new File(base);
            if (file.exists) return read(file);
            if (new File(base + '.bak').exists) throw Error('Unfinished update');
            return '';
        }
        var snapshot = current();
        function save(items) {
            var text = serializePresets(items);
            if (text.length > limit || current() !== snapshot) throw Error('Preset file changed');
            if (!folder.exists && !folder.create()) throw Error('Create preset folder');
            var file = new File(base), backup = new File(base + '.bak'), next = new File(base + '.tmp');
            if (backup.exists || next.exists) throw Error('Unfinished update');
            var target = file.name;
            next.encoding = 'UTF-8';
            if (!next.open('w')) throw Error('Write presets');
            try {
                try {
                    next.lineFeed = 'Unix';
                    if (!next.write(text) || next.error) throw Error('Write presets');
                } finally { next.close(); }
                if (read(next) !== text || current() !== snapshot) throw Error('Verify presets');
                if (snapshot && !file.rename(backup.name)) throw Error('Back up presets');
                if (!next.rename(target)) {
                    if (snapshot) backup.rename(target);
                    throw Error('Replace presets');
                }
                snapshot = text;
                if (backup.exists) backup.remove();
            } finally {
                var tmp = new File(base + '.tmp');
                if (tmp.exists) tmp.remove();
            }
        }
        return {items:snapshot ? parsePresets(snapshot) : [], save:save};
    }

    function formatCount(value, unit) {
        var number = String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        if (currentLocaleCode() === 'ja') return number + uiText(unit);
        if (value === 1 && unit === 'selectedObjectsUnit') return number + ' object';
        if (value === 1 && unit === 'skippedCountUnit') return number + ' item';
        return number + ' ' + uiText(unit);
    }

    function paintLabel(key) {
        var parts = key.split('.');
        var color = 'paint.' + parts[parts.length - 1];
        var part = 'part.' + parts[0];
        if (!UI_TEXT[part]) return uiText('unsupportedPaint');
        return uiFormat(parts[1] === 'stop' ? 'paintStopLabel' : 'paintLabel', {
            color: uiText(UI_TEXT[color] ? color : 'paint.unknown'),
            part: uiText(part)
        });
    }

    function heldItemDetails(items) {
        var lines = [];
        for (var i = 0; i < items.length; ++i) {
            var item = items[i], title = item.layer ? item.layer + " / " : "";
            if (item.path) {
                if (!lines.length) lines.push(uiText("heldPath"));
                title += item.path + "  ";
            }
            title += (item.name ? item.name + "  " : "");
            if (item.grouped) title += uiText(item.repeat ? "heldRepeat" : "heldGroup") + "  ";
            title += "ID " + item.id;
            lines.push(title + "\n" + uiText("held." + item.reason));
        }
        return lines.join("\n\n");
    }

    function addSkippedDetails(panel, result, compact) {
        var lines = [], total = 0;
        function add(label, count) {
            lines.push(label + '  ' + formatCount(count, 'skippedCountUnit'));
            total += count;
        }
        if (result.heldCount) add(uiText('heldCount'), result.heldCount);
        var details = result.unsupportedTypes.concat(result.skipDetails);
        var i, detail;
        for (i = 0; i < details.length; i++) {
            detail = details[i];
            if (detail.key === 'unsupportedObject' && result.unsupportedTypes.length) continue;
            if (detail.key === 'unsupportedPaint' && result.paintDetails.length) continue;
            add(uiText(UI_TEXT[detail.key] ? detail.key : 'otherSkip'), detail.count);
        }
        for (i = 0; i < result.paintDetails.length; i++) {
            detail = result.paintDetails[i];
            add(paintLabel(detail.key), detail.count);
        }
        if (lines.length > (compact ? 3 : 6)) {
            var list = panel.add('listbox', undefined, lines);
            list.preferredSize = [420, compact ? 80 : 145];
        } else {
            for (i = 0; i < lines.length; i++) panel.add('statictext', undefined, lines[i]);
        }
        if (total > result.skippedObjects) panel.add('statictext', undefined, uiText('multipleReasons'));
    }

    function addExpansionDetails(dlg, summary) {
        if (!summary) {
            dlg.add('statictext', undefined, uiText('expansionUnavailable'));
            return;
        }
        var title = uiText('expansionTitle');
        if (summary.affected || !summary.incomplete)
            title += '  ' + formatCount(summary.affected, 'selectedObjectsUnit');
        if (!summary.affected && !summary.incomplete) {
            dlg.add('statictext', undefined, title);
            return;
        }
        var panel = dlg.add('panel', undefined, title);
        panel.alignChildren = 'left';
        panel.spacing = 4;
        var lines = [], total = 0;
        var kinds = {gradient:'swatchGradient', global:'swatchGlobal', spot:'swatchSpot', registration:'swatchRegistration'};
        for (var i = 0; i < summary.details.length; i++) {
            var detail = summary.details[i], parts = detail.key.split('.');
            var prefix = parts[0] === 'art' ? '' :
                uiText(parts[0] === 'blend' ? 'expansionBlend' : 'expansionSymbol') + '  ';
            var kind = parts[1];
            var label = kinds[kind] ? uiFormat('expansionSwatch', {kind:uiText(kinds[kind])}) :
                (kind === 'mesh' ? uiText('MeshItem') : paintLabel(kind + '.gradient'));
            lines.push(prefix + label + '  ' + formatCount(detail.count, 'selectedObjectsUnit'));
            total += detail.count;
        }
        if (lines.length > 4) {
            var list = panel.add('listbox', undefined, lines);
            list.preferredSize = [455, 98];
        } else {
            for (i = 0; i < lines.length; i++) panel.add('statictext', undefined, lines[i]);
        }
        if (total > summary.affected) panel.add('statictext', undefined, uiText('expansionOverlap'));
        if (summary.incomplete) panel.add('statictext', undefined, uiText('expansionIncomplete') + '  ' +
            formatCount(summary.incomplete, 'selectedObjectsUnit'));
        setControlBold(panel.add('statictext', undefined, uiText(IwashiKitGCRBridge.supportsInkConversion() ? 'selectiveExpansion' : 'expansionWarning')));
    }

    // ScriptUI can clip wrapped text inside a fixed multiline box. Let the
    // host size each translated line using its own font and display scale.
    function manualSummary(result, full) {
        var m = result.manual, count = result.manualCount;
        if (!m || m.invalid || (m.bounds || 0) + (m['protected'] || 0) + (m.unknown || 0) !== count ||
            (m.imageFill || 0) > (m.patternFill || 0) || (m.imageStroke || 0) > (m.patternStroke || 0) ||
            (m.name && m.patterns !== 1)) return null;
        function label(key) { return uiText('manual.' + key); }
        function line(key) {
            var suffix = currentLocaleCode() === 'ja' ? (key === 'patterns' ? '種' : '件') : '';
            return label(key) + '  ' + m[key] + suffix;
        }
        var title = label('selected').replace('%1', count);
        var types = [], details = [title];
        function section(key, fields) {
            var rows = [];
            for (var i = 0; i < fields.length; ++i) if (m[fields[i]]) rows.push(line(fields[i]));
            if (rows.length) details.push('', label(key), rows.join('\n'));
            return rows;
        }
        var owners = section('owners', ['path','compound','text','symbol','blend','plugin','other']);
        section('paints', ['patternFill','imageFill','patternStroke','imageStroke']);
        var pattern = m.name ? label('name') + '  ' + m.name : (m.patterns ? line('patterns') : '');
        if (pattern) details.push(pattern);
        var reasons = section('reasons', ['bounds','protected','unknown']);
        section('more', ['fill','stroke','mesh','gradient','global','spot','registration','partial']);
        var advice = [label('reverted'), label('restored')];
        if (m['protected']) advice.push(label('keep'));
        if (m.partial || m.unknown) advice.push(label('check'));
        if (m.imageFill || m.imageStroke) advice.push(label('image'));
        var showTypes = full && reasons.length === 1;
        if (showTypes) {
            if (m.patternFill) types.push(line(m.imageFill === m.patternFill ? 'imageFill' : 'patternFill'));
            if (m.patternStroke) types.push(line(m.imageStroke === m.patternStroke ? 'imageStroke' : 'patternStroke'));
            if (owners.length <= 3) types = types.concat(owners);
            else types.push(label('owners') + '  ' + label('details'));
            if (pattern && pattern.length <= 32 && !/[&]/.test(pattern)) types.push(pattern);
        }
        return {
            title: title,
            panel: showTypes ? 'reportTypes' : 'reportReasons',
            rows: showTypes ? types : reasons,
            note: showTypes ? advice.join('\n') : '',
            text: details.concat([''], advice).join('\n')
        };
    }

    function showManualDetails(text, title) {
        var dialog = new Window('dialog', title || uiText('manual.title'));
        dialog.margins = [18, 16, 18, 14];
        dialog.spacing = 12;
        var body = dialog.add('edittext', undefined, text, {multiline:true, readonly:true, scrolling:true});
        body.preferredSize = [490, 330];
        dialog.defaultElement = dialog.add('button', undefined, 'OK', {name:'ok'});
        dialog.defaultElement.alignment = 'right';
        dialog.show();
    }

    function reportDivider(parent) {
        // A framed section already provides a visual boundary.
        var children = parent.children;
        if (!children.length || children[children.length - 1].type === 'panel') return;
        var line = parent.add('panel');
        line.alignment = ['fill', 'top'];
        line.margins = 0;
        line.preferredSize.height = 1;
        line.maximumSize = [10000, 1];
    }

    function blendEntries(counts) {
        if (!counts) return [];
        var names = uiText('blendNames'), ja = currentLocaleCode() === 'ja';
        // Illustrator panel order, keyed by AIBlendingModeValues.
        var order = [8, 7, 9, 2, 6, 3, 4, 5, 10, 11, 12, 13, 14, 15];
        var entries = [], i;
        for (i = 0; i < order.length; ++i) {
            var id = order[i], count = counts[id];
            if (!count) continue;
            var number = String(count).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
            entries.push(names[id - 2] + (ja ? '（' + number + '件）' : ' (' + number + ')'));
        }
        return entries;
    }

    function addBlendWarning(dlg, history) {
        // Each response counts owners within that pass. The same parent may
        // appear again, so never add counts across passes.
        var stages = [], labels = uiText('blendStages');
        for (var i = 0; i < history.length; ++i) {
            var entries = history[i];
            if (entries.length) stages.push({ label: labels[i], entries: entries });
        }
        if (!stages.length) return;
        reportDivider(dlg);
        var block = dlg.add('group');
        block.orientation = 'column';
        block.alignChildren = 'left';
        block.spacing = 3;
        setControlBold(block.add('statictext', undefined, uiText('blendWarning')));
        var ja = currentLocaleCode() === 'ja', sep = ja ? '、' : ', ', lines = [];
        for (i = 0; i < stages.length; ++i) {
            var stage = stages[i], line = '';
            for (var j = 0; j < stage.entries.length; ++j) {
                var item = stage.entries[j];
                if (!j && stages.length > 1) item = stage.label + (ja ? '　' : '  ') + item;
                var next = line ? line + sep + item : item;
                if (line && block.graphics.measureString(next).width > 440) {
                    lines.push(line);
                    line = item;
                } else line = next;
            }
            lines.push(line);
        }
        if (lines.length > 6) {
            var list = block.add('edittext', undefined, lines.join('\n'), {multiline:true, readonly:true, scrolling:true});
            list.preferredSize = [480, 116];
        } else {
            for (i = 0; i < lines.length; ++i) block.add('statictext', undefined, lines[i]);
        }
    }

    function addReportLines(parent, message, heading) {
        var block = heading ? parent.add('panel', undefined, uiText(heading)) : parent.add('group');
        if (heading) {
            block.alignment = 'fill';
            block.margins = [12, 16, 12, 10];
        }
        block.orientation = 'column';
        block.alignChildren = 'left';
        block.spacing = 3;
        var lines = message.split(/\r\n|\r|\n/);
        for (var i = 0; i < lines.length; i++) {
            block.add('statictext', undefined, lines[i]);
        }
    }

    function retryReason(error) {
        if (error.code === 'retryAppearance') {
            switch (error.detail) {
                case 'visibleBounds': return 'retryBounds';
                case 'smallParent': return 'retrySmall';
                case 'spacerBounds': return 'retrySpacer';
                case 'spacerOwner': return 'retryOwner';
            }
            return 'retryAppearance';
        }
        if (error.code === 'retrySelectionChanged') {
            switch (error.detail) {
                case 'document': return 'retryDocument';
                case 'session': return 'retrySession';
                case 'before': return 'selectionChanged';
                case 'tree': return 'treeChanged';
                case 'noTarget': return 'retryNoTarget';
            }
            return 'retryMismatch';
        }
        if (error.code === 'swatchCatalogChanged') return 'retrySwatches';
        return error.stopKey;
    }

    function stopRetry(key) {
        var error = new Error(uiText(key));
        error.stopKey = key;
        throw error;
    }

    // The native call is synchronous. Draw once before it starts and close
    // before showing any report. A display error must never repeat the call.
    function withStatus(key, operation) {
        var palette;
        try {
            palette = new Window('palette', 'IwashiKit GCR', undefined, { closeButton: false });
            palette.margins = [20, 14, 20, 14];
            var label = palette.add('statictext', undefined, uiText(key));
            label.justify = 'center';
            label.minimumSize.width = 300;
            palette.layout.layout(true);
            palette.center();
            palette.show();
            palette.update();
        } catch (displayError) { }
        try {
            return operation();
        } finally {
            if (palette) {
                try { palette.close(); } catch (closeError) { }
            }
        }
    }

    function showRetryStop(message, initial) {
        var notice = new Window('dialog', uiText(initial ? 'initialStopTitle' : 'retryStopTitle'));
        notice.orientation = 'column';
        notice.alignChildren = 'fill';
        notice.margins = [18, 16, 18, 14];
        notice.spacing = 12;
        addReportLines(notice, message, 'reportStop');
        notice.defaultElement = notice.add('button', undefined, 'OK', {name:'ok'});
        notice.defaultElement.alignment = 'right';
        notice.show();
    }

    function showCompletionDialog(result, options, elapsedSeconds, canRetry, retry, selectionFailed, priorModes, finish) {
        var showExpansion = canRetry && !retry &&
            (options.skipGradients || (options.ignoredSwatches && options.ignoredSwatches.length));
        var compact = showExpansion && result.expansion &&
            (result.expansion.affected || result.expansion.incomplete);
        var reviewOnly = retry && !result.selectedObjects && !result.skippedObjects &&
            (result.appearanceCount > 0 || result.manualCount > 0);
        var dlg = new Window('dialog', uiText(reviewOnly ? 'reviewTitle' : (retry ? 'retryTitle' : 'completionTitle')));
        dlg.orientation = 'column';
        dlg.alignChildren = 'fill';
        dlg.margins = [18, 16, 18, 14];
        dlg.spacing = compact || result.heldGroups || result.priorSkipped || result.overprintAdjustedPaints ? 7 : 10;

        if (!reviewOnly) {
            var metrics = dlg.add('group');
            metrics.orientation = 'row';
            metrics.spacing = 26;
            var left = metrics.add('group');
            var right = metrics.add('group');
            metrics.alignChildren = 'top';
            left.spacing = right.spacing = 6;
            left.orientation = right.orientation = 'column';
            left.alignChildren = right.alignChildren = 'left';
            left.add('statictext', undefined, uiText('selectedObjects') + '  ' +
                formatCount(result.selectedObjects, 'selectedObjectsUnit'));
            right.add('statictext', undefined, uiText('changedObjects') + '  ' +
                formatCount(result.changedObjects, 'selectedObjectsUnit'));
            var hasKOnlyCount = typeof result.kOnlyObjects === 'number';
            if (hasKOnlyCount) {
                var kOnly = right.add('statictext', undefined, uiText('kOnlyObjects') + '  ' +
                    formatCount(result.kOnlyObjects, 'selectedObjectsUnit'));
                kOnly.helpTip = uiText('kOnlyHelp');
            }
            if (result.processInkObjects > 0)
                right.add('statictext', undefined, uiText('processInkObjects') + '  ' +
                    formatCount(result.processInkObjects, 'selectedObjectsUnit'));
            var timeColumn = hasKOnlyCount && !result.ignoredObjects ? left : right;
            timeColumn.add('statictext', undefined, uiText('processingTime') + '  ' +
                elapsedSeconds.toFixed(3) + ' ' + uiText('secondsUnit'));
            if (result.ignoredObjects > 0) {
                left.add('statictext', undefined, uiText('ignoredObjects') + '  ' +
                    formatCount(result.ignoredObjects, 'selectedObjectsUnit')).helpTip = uiText('inkCountHelp');
            }
        }
        if (result.ignoredSwatches.length > 0) {
            var ignored = dlg.add('panel', undefined, uiText('ignoredSwatchesResult'));
            createSwatchList(ignored, result.ignoredSwatches, 350,
                Math.min(compact ? 2 : 6, result.ignoredSwatches.length) * 22 + 8, false, false);
        }
        if (result.issues.length > 0) {
            var errors = dlg.add('panel', undefined, uiText('issues'));
            errors.alignChildren = 'left';
            for (var j = 0; j < result.issues.length; j++) {
                var issue = result.issues[j];
                errors.add('statictext', undefined, uiText(issue.key) + '  ' + formatCount(issue.count, 'skippedCountUnit'));
            }
        }
        if (result.skippedObjects > 0) {
            var skipped = dlg.add('panel', undefined, uiText('skippedCount') + '  ' +
                formatCount(result.skippedObjects, 'skippedCountUnit'));
            skipped.alignChildren = 'left';
            if (compact) skipped.spacing = 4;
            addSkippedDetails(skipped, result, compact);
            if (retry && result.retryStop) {
                var stopKey = {limit:'retryLimit', unchanged:'retryUnchanged', exhausted:'retryExhausted'}[result.retryStop];
                if (stopKey) {
                    addReportLines(skipped, uiText(stopKey));
                }
            }
            if (selectionFailed) {
                addReportLines(skipped, uiText(result.selectionReason || 'retrySelectionError'));
            } else if (result.selectedSkippedObjects < result.skippedObjects) {
                addReportLines(skipped, uiFormat('skippedObjectsPartiallySelected', {
                    selected: result.selectedSkippedObjects, total: result.skippedObjects
                }));
            } else {
                var selected = skipped.add('statictext', undefined,
                    uiText(canRetry || retry || result.paintDetails.length ? 'selectedWithPaint' : 'skippedObjectsSelected'));
                setControlBold(selected);
            }
        }
        var modeHistory = priorModes || [];
        modeHistory.push(blendEntries(result.blendModes));
        addBlendWarning(dlg, modeHistory);
        if (result.overprintAdjustedPaints > 0) {
            addReportLines(dlg, uiText('autoBlackOverprintNotice'), 'reportOverprint');
        }
        var appearance = retry && result.appearanceCount > 0;
        if (result.heldGroups > 0 && (!canRetry || appearance)) {
            reportDivider(dlg);
            addReportLines(dlg, uiText('heldNote'));
        }
        if (result.priorSkipped > 0) {
            reportDivider(dlg);
            addReportLines(dlg, uiText('priorNote').replace('%1', result.priorSkipped));
        }
        var manual = result.manualCount > 0 && manualSummary(result, reviewOnly && !canRetry);
        if (result.manualCount > 0 && !reviewOnly) reportDivider(dlg);
        if (manual) {
            setControlBold(dlg.add('statictext', undefined, manual.title));
            if (manual.rows.length) addReportLines(dlg, manual.rows.join('\n'), manual.panel);
            if (manual.note) addReportLines(dlg, manual.note);
        } else if (result.manualCount > 0) {
            addReportLines(dlg, uiText('manualNote').replace('%1', result.manualCount));
        }
        if (result.legacyTextRisk) {
            addReportLines(dlg, uiText('updateForText'), 'reportStop');
        } else if (appearance) {
            addReportLines(dlg, uiText('appearanceNote').replace('%1', result.appearanceCount), 'reportAppearance');
        } else if (canRetry) {
            if (showExpansion) addExpansionDetails(dlg, result.expansion);
            var guidance = uiText(IwashiKitGCRBridge.supportsDeferral() ? 'deferredRetryNote' : 'retryNote');
            if (options.keepSelection) guidance = uiText('keepNote');
            if (result.heldGroups > 0) guidance = uiText('heldNote') + '\n' + guidance;
            addReportLines(dlg, guidance, 'reportExpand');
        }
        var buttons = dlg.add('group');
        buttons.alignment = 'right';
        buttons.spacing = 10;
        var requested = false;
        if (result.heldItems) {
            var heldButton = buttons.add('button', undefined, uiText('heldDetails'));
            heldButton.onClick = function () {
                showManualDetails(heldItemDetails(result.heldItems), uiText('heldTitle'));
            };
            if (canRetry && !manual) {
                buttons = dlg.add('group');
                buttons.alignment = 'right';
                buttons.spacing = 10;
            }
        }
        if (manual) {
            var details = buttons.add('button', undefined, uiText('manual.details'), {name:'details'});
            details.onClick = function () { showManualDetails(manual.text); };
            if (canRetry && finish && finish.token) {
                buttons = dlg.add('group');
                buttons.alignment = 'right';
                buttons.spacing = 10;
            }
        }
        if (canRetry) {
            var expand = buttons.add('button', undefined, uiText(appearance ? 'appearanceButton' : 'retryButton'));
            if (appearance) expand.preferredSize.width = Math.ceil(expand.graphics.measureString(expand.text).width) + 42;
            expand.onClick = function () { requested = true; dlg.close(); };
        }
        var closeLabel = result.skippedObjects > 0 || appearance || result.manualCount > 0 || result.priorSkipped > 0 ? uiText('selectAndExit') : 'OK';
        if (finish && finish.token && closeLabel !== 'OK') {
            var keepSkipped = buttons.add('button', undefined, uiText('skippedExit'), {name:'cancel'});
            var restore = buttons.add('button', undefined, uiText('restoreExit'), {name:'ok'});
            keepSkipped.onClick = function () { finish.skipped = true; dlg.close(2); };
            restore.onClick = function () { dlg.close(1); };
            dlg.cancelElement = keepSkipped;
            dlg.defaultElement = restore;
        } else {
            dlg.defaultElement = buttons.add('button', undefined, closeLabel, { name: 'ok' });
        }
        dlg.show();
        return requested;
    }

    function restoreSelection(doc, items) {
        try { doc.selection = null; } catch (error) { }
        try { app.selection = null; } catch (error) { }
        try { app.executeMenuCommand('deselectall'); } catch (error) { }
        var restored = false;
        for (var i = 0; i < items.length; i++) {
            try {
                items[i].selected = true;
                if (items[i].selected) restored = true;
            } catch (error) { }
        }
        if (restored) {
            try { app.redraw(); } catch (error) { }
        }
    }

    // Each pass expands only the unsupported attribute. In particular, do
    // not flatten a gradient fill when outlining a pattern stroke.
    function expansionMask(item, state) {
        if (!IwashiKitGCRBridge.supportsInkConversion()) return 7;
        if (/^(SymbolItem|PluginItem|RadialRepeat(Item)?|GridRepeat(Item)?|Symmetry(Repeat)?(Item)?|MirrorRepeat(Item)?)$/.test(item.typename) ||
            /[:;][BS]/.test(state)) return 1;
        var mask = 0;
        if (/[:;][FG]/.test(state)) mask |= 2;
        if (/[:;][PT]/.test(state)) mask |= 4;
        if (item.typename === 'TextFrame') mask |= 1;
        if (!mask) selectionError();
        return mask;
    }

    function expandSelectedArtwork(mask) {
        var name = 'GCR' + new Date().getTime() + '_' + Math.floor(Math.random() * 1000000);
        var dir = new Folder(Folder.temp.fsName + '/' + name);
        if (dir.exists || !dir.create()) throw Error(uiText('retryFileError'));
        var file = new File(dir.fsName + '/expand.aia');
        var loaded = false, opened = false;
        try {
            var hex = '';
            for (var i = 0; i < name.length; i++) hex += name.charCodeAt(i).toString(16);
            var action = [
                '/version 3', '/name [ ' + name.length + ' ' + hex + ' ]',
                '/isOpen 0', '/actionCount 1', '/action-1 {',
                '/name [ 6 457870616e64 ]', '/keyIndex 0', '/colorIndex 0',
                '/isOpen 0', '/eventCount 1', '/event-1 {',
                '/useRulersIn1stQuadrant 0', '/internalName (ai_plugin_expand)',
                '/localizedName [ 6 457870616e64 ]', '/isOpen 0', '/isOn 1',
                '/hasDialog 1', '/showDialog 0', '/parameterCount 5'
            ];
            // Object, fill, stroke, gradient to mesh, gradient steps.
            var keys = [1868720756, 1718185068, 1937011307, 1936553064, 1937007984];
            for (i = 0; i < keys.length; i++) {
                action.push('/parameter-' + (i + 1) + ' { /key ' + keys[i] +
                    ' /showInPalette 4294967295 /type ' +
                    (i === 4 ? '(integer) /value 255' : '(boolean) /value ' + (i < 3 && (mask & (1 << i)) ? 1 : 0)) + ' }');
            }
            action.push('}', '}');
            if (!file.open('w')) throw Error(uiText('retryFileError'));
            opened = true;
            if (!file.write(action.join('\n') + '\n') || !file.close()) throw Error(uiText('retryFileError'));
            opened = false;
            app.loadAction(file);
            loaded = true;
            app.doScript('Expand', name, false);
        } finally {
            try {
                if (loaded) app.unloadAction(name, '');
            } finally {
                if (opened) file.close();
                if (file.exists) file.remove();
                dir.remove();
            }
        }
    }

    // The AIP consumes its swatch catalog on each apply. Refresh before editing.
    function retrySettings(options) {
        var ignored = options.ignoredSwatches;
        if (!ignored || !ignored.length) return options;
        var catalog = IwashiKitGCRBridge.listIgnoredSwatches();
        if (catalog.failures) stopRetry('retrySwatches');
        // Catalog IDs change after apply. Only a unique match of kind and
        // exact name may replace a previously selected swatch.
        var byName = {}, i, entry, id;
        for (i = 0; i < catalog.entries.length; i++) {
            entry = catalog.entries[i];
            id = '#' + entry.kind + ':' + entry.name;
            byName[id] = byName.hasOwnProperty(id) ? null : entry;
        }
        var copy = {};
        for (var key in options) if (options.hasOwnProperty(key)) copy[key] = options[key];
        copy.ignoredSwatches = [];
        for (i = 0; i < ignored.length; i++) {
            entry = ignored[i];
            var match = byName['#' + entry.kind + ':' + entry.name];
            if (!match) stopRetry('retrySwatches');
            copy.ignoredSwatches.push(match);
        }
        return copy;
    }

    // A redraw may drop compound paths or collapse siblings into their group.
    // Compare the leaves only when the top-level selection actually changed.
    function selectedLeaves(items) {
        var stack = items.slice(0), leaves = {}, count = 0;
        while (stack.length) {
            var item = stack.pop();
            if (item.typename === 'GroupItem') {
                var children = item.pageItems, n = children.length;
                if (!n) return null;
                for (var i = 0; i < n; i++) stack.push(children[i]);
            } else {
                var id = item.uuid, key = '#' + id;
                if (!id || leaves[key]) return null;
                leaves[key] = item;
                count++;
            }
        }
        return {items:leaves, count:count};
    }

    function preserveCompounds(items) {
        for (var i = 0; items && i < items.length; i++) {
            if (items[i].typename === 'CompoundPathItem') items[i].selected = true;
        }
    }

    function redrawNativeSelection(doc) {
        if (app.activeDocument !== doc) return false;
        var before = doc.selection;
        if (!before || !before.length) return false;
        before = before.slice(0);
        var ids = selectionIDs(before);
        if (!ids) return false;
        // Confirm the SDK's compound selection before redraw commits the
        // initial edit. Restoring it afterwards can add a selection-only Undo.
        preserveCompounds(before);
        app.redraw();
        if (app.activeDocument !== doc) return false;
        var current = doc.selection || [];
        if (selectionIDs(current) === ids) return true;
        var expected = selectedLeaves(before), actual = selectedLeaves(current), key;
        if (!expected || !actual) return false;
        for (key in actual.items)
            if (actual.items.hasOwnProperty(key) && !expected.items[key]) return false;
        // Never clear or replace a selection. Only restore items lost inside
        // this synchronous redraw, never after the user has seen the dialog.
        if (actual.count === expected.count) return true;
        for (key in expected.items) {
            if (expected.items.hasOwnProperty(key) && !actual.items[key])
                expected.items[key].selected = true;
        }
        if (app.activeDocument !== doc) return false;
        actual = selectedLeaves(doc.selection || []);
        if (!actual || actual.count !== expected.count) return false;
        for (key in expected.items)
            if (expected.items.hasOwnProperty(key) && !actual.items[key]) return false;
        return true;
    }

    function selectionIDs(items) {
        var ids = [];
        for (var i = 0; items && i < items.length; i++) {
            if (!items[i].uuid) return '';
            ids.push(items[i].uuid);
        }
        return ids.sort().join(',');
    }

    // Illustrator may expose a selected blend as a path inside its internal
    // group after redraw. Only accept a one-to-one match to the original IDs.
    function matchesSelection(selected, items, ids) {
        if (!selected || selected.length !== items.length) return false;
        if (selectionIDs(selected) === ids) return true;
        var plugins = {}, owners = [];
        for (var i = 0; i < items.length; i++) {
            if (items[i].typename === 'PluginItem') plugins['#' + items[i].uuid] = true;
        }
        for (i = 0; i < selected.length; i++) {
            var item = selected[i];
            if (item.typename === 'PathItem') {
                var group = item.parent;
                var owner = group && group.typename === 'GroupItem' && group.parent;
                if (owner && owner.typename === 'PluginItem' && plugins['#' + owner.uuid] && owner.selected)
                    item = owner;
            }
            owners.push(item);
        }
        return selectionIDs(owners) === ids;
    }

    // A redraw can drop nested selections. Re-select only when needed and
    // reject a parent group substituted for the intended art (GCR-20261219-04).
    function ensureSelection(doc, items, ids) {
        if (!ids || app.activeDocument !== doc) return false;
        if (matchesSelection(doc.selection, items, ids)) return true;
        restoreSelection(doc, items);
        if (matchesSelection(doc.selection, items, ids)) return true;
        restoreSelection(doc, []);
        app.redraw();
        return false;
    }

    function hasExpansionTarget(result) {
        if (!result.expansionProbe) return true; // Older AIPs support one manual pass.
        if (result.hasExpansionTargets !== undefined) return result.hasExpansionTargets;
        var i;
        for (i = 0; i < result.unsupportedTypes.length; i++)
            if (/^(BlendItem|SymbolItem)$/.test(result.unsupportedTypes[i].key)) return true;
        for (i = 0; i < result.paintDetails.length; i++)
            if (/^(fill|stroke|appearance|content|textFill|textStroke)\.(pattern|gradient)$/.test(result.paintDetails[i].key)) return true;
        return false;
    }

    function selectionError() { stopRetry('retrySelectionError'); }

    function currentItem(doc, id, known, scope) {
        // Repeat objects expose uuid but getPageItemFromUuid throws on 31.0.1.
        // Only use references still matching a previously verified UUID.
        if (known) {
            try { if (String(known.uuid) === id) return known; } catch (stale) {}
        }
        try {
            var item = doc.getPageItemFromUuid(id);
            if (item && String(item.uuid) === id) return item;
        } catch (unsupported) {}
        // A symbol may have exposed a group containing a repeat. Index only
        // the selected group subtrees, once per pass, before changing selection.
        if (scope && !scope.index) {
            scope.index = {};
            var stack = scope.roots.slice(0);
            while (stack.length) {
                var group = stack.pop();
                if (group.typename !== 'GroupItem') continue;
                // Illustrator 31 omits repeats from GroupItem.pageItems.
                var lists = [group.radialRepeatItems, group.gridRepeatItems,
                             group.symmetryRepeatItems, group.groupItems];
                for (var l = 0; l < lists.length; l++) {
                    var children = lists[l];
                    for (var i = 0, n = children ? children.length : 0; i < n; ++i) {
                        var child = children[i];
                        scope.index['#' + child.uuid] = child;
                        if (child.typename === 'GroupItem') stack.push(child);
                    }
                }
            }
        }
        if (scope && scope.index['#' + id]) return scope.index['#' + id];
        selectionError();
    }

    function inTree(item, ids) {
        for (var p = item; p && p.typename !== 'Layer' && p.typename !== 'Document'; p = p.parent) {
            if (p.uuid && ids['#' + p.uuid]) return true;
        }
        return false;
    }

    // A redraw here can drop a direct selection inside an expanded group.
    // Verify the exact subset before allowing the next destructive action.
    function selectExact(doc, items) {
        var ids = selectionIDs(items);
        if (app.activeDocument !== doc) stopRetry('retryDocument');
        if (!ids) selectionError();
        if (matchesSelection(doc.selection, items, ids)) return;
        doc.selection = null;
        for (var i = 0; i < items.length; i++) items[i].selected = true;
        if (!matchesSelection(doc.selection, items, ids)) selectionError();
    }

    function expandForRetry(doc, options, roots, probe, reportOnly) {
        if (!probe) {
            expandSelectedArtwork(7);
            app.redraw();
            if (app.activeDocument !== doc) stopRetry('retryDocument');
            if (!doc.selection || !doc.selection.length)
                stopRetry('retryEmpty');
            return true;
        }

        var stop = 'limit';
        var seen = {}, previous = {}, saved = {}, references = {}, pass, i;
        // Scan only the output of the last action. Keep completed siblings and
        // enclosing groups by UUID, never by stale DOM references across Expand.
        for (pass = 0; pass < 10; pass++) {
            if (app.activeDocument !== doc) stopRetry('retryDocument');
            if (!selectionIDs(roots)) selectionError();
            var plan = IwashiKitGCRBridge.inspectExpansion(options, currentLocaleCode());
            if (!plan.length) { stop = 'exhausted'; break; }
            var scope = { roots: roots }, state = [], selected = {}, candidates = {}, next = {}, items = [], todo = [];
            for (i = 0; i < roots.length; i++) selected['#' + roots[i].uuid] = roots[i];
            for (i = 0; i < plan.length; i++) {
                var row = plan[i], key = '#' + row.id;
                state.push(row.state);
                next[key] = row.state;
                if (previous[key] === row.state) continue;
                var item = currentItem(doc, row.id, selected[key], scope);
                if (!inTree(item, selected)) selectionError();
                candidates[key] = true;
                items.push(item);
            }
            // Illustrator may assign fresh UUIDs even when nothing changed.
            var signature = '#' + state.sort().join('|');
            if (seen[signature] || !items.length) { stop = 'unchanged'; break; }
            seen[signature] = true;
            previous = next;
            for (i = 0; i < items.length; i++)
                if (!inTree(items[i].parent, candidates)) todo.push(items[i]);
            for (i = 0; i < roots.length; i++) {
                var id = String(roots[i].uuid);
                if (!candidates['#' + id]) {
                    saved['#' + id] = id;
                    references['#' + id] = roots[i];
                    // Original skipped owners that did not need Expand must
                    // remain in the report and selection, never in the color pass.
                    if (!pass) reportOnly.push(id);
                }
            }
            // Mixed selections require independent actions. Only siblings at
            // the same depth are batched. Never feed a result into a later
            // batch until it has been inspected again by the plug-in.
            var batches = {}, masks = [], outputs = [], mask, b;
            for (i = 0; i < todo.length; i++) {
                var uuid = String(todo[i].uuid);
                mask = expansionMask(todo[i], next['#' + uuid]);
                if (!batches[mask]) { batches[mask] = []; masks.push(mask); }
                batches[mask].push({ id: uuid, item: todo[i] });
            }
            for (b = 0; b < masks.length; b++) {
                var batch = batches[masks[b]], targets = [];
                for (i = 0; i < batch.length; i++)
                    targets.push(currentItem(doc, batch[i].id, batch[i].item));
                selectExact(doc, targets);
                expandSelectedArtwork(masks[b]);
                if (app.activeDocument !== doc) stopRetry('retryDocument');
                if (!doc.selection || !doc.selection.length)
                    stopRetry('retryEmpty');
                var resultItems = doc.selection;
                for (i = 0; i < resultItems.length; i++)
                    outputs.push({ id: String(resultItems[i].uuid), item: resultItems[i] });
            }
            roots = [];
            for (i = 0; i < outputs.length; i++)
                roots.push(currentItem(doc, outputs[i].id, outputs[i].item));
            if (masks.length > 1) selectExact(doc, roots);
        }
        if (!pass) return false;

        // Retain the outermost surviving owners exactly once. A parent group
        // can already contain the output of several nested expansions.
        var all = [], combined = [];
        for (i = 0; i < roots.length; i++) {
            var lastID = String(roots[i].uuid);
            saved['#' + lastID] = lastID;
            references['#' + lastID] = roots[i];
        }
        for (var k in saved) if (saved.hasOwnProperty(k)) all.push(currentItem(doc, saved[k], references[k]));
        for (i = 0; i < all.length; i++)
            if (!inTree(all[i].parent, saved)) combined.push(all[i]);
        selectExact(doc, combined);
        // Flush DOM selection once. Otherwise the final SDK selection may still
        // appear as the pre-conversion set until after the report is built.
        app.redraw();
        selectExact(doc, combined);
        return stop;
    }

    function apply(doc, options, retryStart, reportOnly, legacyStop, priorModes) {
        var finish = {};
        try {
            applyPass(doc, options, retryStart, reportOnly, legacyStop, priorModes, finish);
        } finally {
            if (finish.token) {
                try {
                    if (app.activeDocument !== doc) throw Error('document');
                    IwashiKitGCRBridge.finishSelection(finish.token, finish.skipped);
                    app.redraw();
                } catch (restoreError) { alert(uiText('restoreFailed'), 'IwashiKit GCR'); }
            }
        }
    }

    // Older plug-ins cannot exclude individual frames from a native retry.
    // Only inspect pending artwork when the native report lacks that guard.
    function allowTextExpansion(doc, result) {
        if (result.textExpansionGuard) return true;
        var items = [], art;
        function hold(reason) {
            var item = {name:"", id:"?", reason:reason};
            try {
                item.id = art.uuid;
                item.name = String(art.name || art.typename).replace(/[\x00-\x1f\x7f\u2028\u2029]/g, " ");
            } catch (ignoreLabel) {}
            items.push(item);
        }
        function visible(s) {
            return s.replace(/[\s\x00-\x1f\x85\xad\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff]/g, "");
        }
        function any(list) { return list && list.length; }
        try {
            if (!any(doc.textFrames) && !any(doc.radialRepeatItems) &&
                !any(doc.gridRepeatItems) && !any(doc.symmetryItems)) return true;
            var pending = [doc.selection];
            while (pending.length) {
                var list = pending.pop(), n = list.length;
                for (var j = 0; j < n; ++j) {
                    art = list[j];
                    var type = art.typename;
                    if (type === "GroupItem") pending.push(art.pageItems);
                    else if (/Repeat|Symmetry/.test(type)) {
                        // Private repeat sources are not exposed as DOM children.
                        hold("repeatUnknown");
                    } else if (type === "TextFrame") {
                        var length = visible(art.contents).length;
                        if (!length) hold("noGlyph");
                        else if (art.kind !== TextType.POINTTEXT) {
                            var lines = art.lines, count = lines.length, offset = 0;
                            for (var i = 0; i < count; ++i) offset += visible(lines[i].contents).length;
                            if (offset !== length) hold("overflow");
                        }
                    }
                }
            }
        } catch (unreadable) { hold("textUnknown"); }
        if (!items.length) return true;
        result.legacyTextRisk = true;
        result.heldItems = items;
        return false;
    }

    function applyPass(doc, options, retryStart, reportOnly, legacyStop, priorModes, finish) {
        var retry = retryStart !== undefined;
        if (!retry) options.keepSelection = IwashiKitGCRBridge.supportsKeepSelection();
        var swatchesByID = {}; // Valid only for this run and its native retry tokens.
        var start = retry ? retryStart : new Date().getTime();
        var result;
        try {
            // Synchronize pending DOM edits before the SDK changes selection.
            if (!retry) app.redraw();
            options.selectSkippedObjects = true;
            var token = IwashiKitGCRBridge.captureSelection();
            var before = token ? null : selectionIDs(doc.selection);
            result = withStatus('converting', function () {
                if (app.activeDocument !== doc) stopRetry('retryDocument');
                if (!token && before !== selectionIDs(doc.selection)) stopRetry('selectionChanged');
                var report = IwashiKitGCRBridge.applyInteractive(options, currentLocaleCode(), reportOnly || [], token, !retry, swatchesByID);
                if (options.keepSelection && report.managed) finish.token = token;
                // SDK redraw alone leaves stale selection outlines behind ScriptUI.
                // Confirm before presenting any choice. A repaired selection gets
                // one more draw and a read-only check, never another conversion.
                if (report.managed && report.skippedObjects) {
                    report.selectionFailed = true;
                    try {
                        for (var pass = 0; pass < 2; pass++) {
                            if (!report.confirmToken) { report.selectionReason = 'confirmMissing'; break; }
                            if (app.activeDocument !== doc) { report.selectionReason = 'retryDocument'; break; }
                            app.redraw();
                            if (app.activeDocument !== doc) { report.selectionReason = 'retryDocument'; break; }
                            var step = IwashiKitGCRBridge.confirmSelection(report.confirmToken);
                            if (step === 'redraw') continue;
                            if (step === 'expand') report.retryToken = report.confirmToken;
                            report.selectionFailed = false;
                            break;
                        }
                    } catch (confirmationError) {
                        // Preserve the completed edit. A failed check never authorizes a retry.
                        report.selectionReason = {document:'retryDocument', tree:'confirmTree',
                            selection:'retrySelectionError', session:'retrySession'}[confirmationError.detail] || 'confirmMissing';
                    }
                }
                return report;
            });
        } catch (error) {
            var key = {
                noDocument: 'requireCMYK',
                requiresCMYK: 'requireCMYK',
                noSelection: 'requireSelection',
                retrySelectionChanged: 'retrySelectionError',
                swatchCatalogChanged: 'swatchCatalogChanged',
                gcrConversion: 'gcrConversion',
                apply: 'applyReverted',
                rollback: 'rollbackFailed'
            }[error.code];
            if (!retry && (error.code === 'retrySelectionChanged' || error.stopKey)) {
                showRetryStop(uiText(error.stopKey || (error.detail === 'snapshot' ? 'snapshotFailed' : 'selectionChanged')), true);
                return;
            }
            if ((retry || error.stopKey) && retryReason(error)) {
                showRetryStop(uiText(retryReason(error)) + '\n' + uiText('retryCheck'));
                return;
            }
            var message = key ? uiText(key) : uiText('applyFailed') + '\n' + error.message;
            alert((retry ? uiText('retryApplyError') + '\n' : '') + message, 'IwashiKit GCR');
            return;
        }
        if (result.selectionFailed) finish.token = null;
        if (!retry && options.dialogState) {
            try { IwashiKitGCRBridge.saveDialog(options.dialogState); }
            catch (saveError) { alert(uiText('saveFailed'), 'IwashiKit GCR'); }
        }
        if (typeof legacyStop === 'string') result.retryStop = legacyStop;
        if (!result.documentRedrawn && !result.selectedSkippedObjects && !(result.managed && result.skippedObjects)) app.redraw();
        var elapsed = (new Date().getTime() - start) / 1000;
        // Illustrator may expose all selected children as one GroupItem.
        // A native retry verifies the original owners and the parent's appearance
        // in the SDK. Do not replace that selection with DOM objects.
        var nativeRetry = !retry && !!result.retryToken;
        var finalSelection = [], ids = '';
        if (!result.managed && !nativeRetry && result.selectedSkippedObjects > 0) {
            var selected = doc.selection;
            if (selected && selected.length === result.selectedSkippedObjects) {
                finalSelection = selected.slice(0);
                ids = selectionIDs(finalSelection);
            }
        }
        // The SDK reports its own redraw, but Illustrator can still display
        // the original selection behind a modal ScriptUI dialog.
        var selectionFailed = !!result.selectionFailed;
        if (!result.managed && result.selectedSkippedObjects > 0) {
            if (nativeRetry) {
                try { selectionFailed = !redrawNativeSelection(doc); }
                catch (selectionError) { selectionFailed = true; }
            } else {
                // Pre-native AIPs can also lose compounds. Keep the visual
                // selection, but never authorize expansion of a promoted parent.
                try {
                    preserveCompounds(selected);
                    app.redraw();
                    selectionFailed = !ensureSelection(doc, finalSelection, ids);
                } catch (legacySelectionError) { selectionFailed = true; }
            }
        }
        var canRetry = result.managed ? !selectionFailed && nativeRetry : !retry && !selectionFailed && result.skippedObjects > 0 &&
            result.selectedSkippedObjects === result.skippedObjects && hasExpansionTarget(result);
        if (canRetry) canRetry = allowTextExpansion(doc, result);
        var history = priorModes || [];
        var requested = showCompletionDialog(result, options, elapsed, canRetry, retry, selectionFailed, history, finish);
        if (selectionFailed || (result.managed && !nativeRetry)) return;
        var started = new Date().getTime(), next, retained = [];
        // A one-use token binds the exact selection and settings to the initial report.
        // Never fall back to JSX after a native retry, even on transport failure.
        if (nativeRetry) {
            if (!requested || !canRetry) return;
            // At most one separately approved appearance expansion. Never
            // reuse a token or apply GCR to the whole selection again.
            for (var stage = 0; stage < 2; stage++) {
                started = new Date().getTime();
                if (app.activeDocument !== doc) {
                    showRetryStop(uiText('retryDocument'));
                    return;
                }
                try {
                    next = withStatus(stage === 0 ? 'expanding' : 'expandingAppearance', function () {
                        if (app.activeDocument !== doc) stopRetry('retryDocument');
                        return IwashiKitGCRBridge.retryInteractive(result.retryToken, options, swatchesByID);
                    });
                } catch (error) {
                    if (error.code === 'retryRecovery' || error.code === 'retrySelectionChanged') finish.token = null;
                    var reason = retryReason(error);
                    if (reason) showRetryStop(uiText(reason));
                    else if (error.code === 'retryReverted') alert(uiText('retryReverted'), 'IwashiKit GCR');
                    else {
                        var warning = uiText('retryRecovery');
                        if (error.code !== 'retryRecovery') warning += '\n' + (error.code || error.message);
                        alert(warning, 'IwashiKit GCR');
                    }
                    return;
                }
                var offer = stage === 0 && !!next.retryToken && allowTextExpansion(doc, next);
                if (!showCompletionDialog(next, options, (new Date().getTime() - started) / 1000, offer, true, false, history, finish) || !offer) return;
                result = next;
            }
            return;
        }
        try {
            if (app.activeDocument !== doc) stopRetry('retryDocument');
            if (!result.selectedSkippedObjects) {
                if (doc.selection && doc.selection.length) restoreSelection(doc, []);
                return;
            }
            if (!ensureSelection(doc, finalSelection, ids)) stopRetry('retrySelectionError');
            if (!requested || !canRetry) return;
            next = retrySettings(options);
        } catch (error) {
            if (retryReason(error)) showRetryStop(uiText(retryReason(error)));
            else alert(error.message, 'IwashiKit GCR');
            return;
        }
        try {
            var stop = withStatus('expanding', function () {
                if (app.activeDocument !== doc) stopRetry('retryDocument');
                if (!matchesSelection(doc.selection, finalSelection, ids)) stopRetry('retrySelectionError');
                return expandForRetry(doc, next, finalSelection, result.expansionProbe, retained);
            });
            if (!stop) {
                showRetryStop(uiText('retryNoTarget'));
                return;
            }
        } catch (error) {
            if (retryReason(error)) showRetryStop(uiText(retryReason(error)) + '\n' + uiText('retryCheck'));
            else alert(uiText('retryFailed') + '\n' + error.message, 'IwashiKit GCR');
            return;
        }
        apply(doc, next, started, retained, stop, history);
    }

    return { show: showConvertOptionsDialog, apply: apply };
}());

function applyWithIwashiKit(doc, options) {
    iwashiKitOptions.apply(doc, options);
}

/////////////////////////////////////////
// メイン処理関数
/////////////////////////////////////////

// 変換を実行し、処理結果を表示する
(
    function main() {
        var host = {};
        var doc = validateActiveDocument(host);
        if (!doc) return;

        if (host.available) {
            var kitOptions = showConvertOptionsDialog(null, doc, true);
            if (kitOptions && kitOptions.ok) applyWithIwashiKit(doc, kitOptions);
            return;
        }

        resetSkipCount();

        var stats = collectSelectionStats(true);
        if (!stats || stats.cancelled) return;

        var opt = showConvertOptionsDialog(stats, doc);
        if (!opt || !opt.ok) {
            // ユーザーがキャンセルした場合は処理を中止
            return;
        }
        SATURATION_BOOST_ENABLED = opt.enableSaturationBoost;
        SATURATION_BOOST_PCT = opt.saturationBoostPct;
        CMY_K_BALANCE_ENABLED = opt.enableCMYKBalance;
        CMY_K_BALANCE_VALUE = opt.cmyKBalanceValue;
        K_BOOST_ENABLED = opt.enableKBoost;
        LIGHT_COLOR_PROTECT_ENABLED = opt.enableLightColorProtect;
        AVOID_AUTO_BLACK_OVERPRINT_ENABLED = opt.avoidAutoBlackOverprint;
        colorDocument = doc;
        ignoredSwatchRules = createIgnoredSwatchRules(opt.ignoredSwatches);

        gProgress = createProgressBar(stats.planned > 0 ? stats.planned : 100);
        var t0 = nowMs();

        // 選択オブジェクトへ適用（色の置換）
        var appliedInfo = null;
        var totalSec = 0;
        var conversionEndMs = t0;
        var cleanupStartMs = t0;
        var cleanupEndMs = t0;
        var completionInfo = null;
        var cancelled = false;
        var finalSkippedItems = [];
        try {
            try {
                appliedInfo = applyToSelection(stats.items);
            } finally {
                // 名前を識別に使う変換ループの後で改名する。中断時も変換済みの分を反映する。
                applyPendingSpotRenames(doc);
            }
            if (AVOID_AUTO_BLACK_OVERPRINT_ENABLED) {
                appliedInfo.count += applyAutoBlackOverprint(doc);
            }
            finalSkippedItems = collectFinalSkippedItems(stats);
            conversionEndMs = nowMs();
            var skippedDetails = [];
            addSkipBreakdownEntries(skippedDetails, stats.unsupportedBreakdown);
            addSkipBreakdownEntries(skippedDetails, gSkipBreakdown);
            var completionSelectedObjectCount = stats.selectedObjectCount + stats.unsupportedObjectCount;
            completionInfo = {
                selectedObjectCount: formatNumberWithUnit(completionSelectedObjectCount, 'selectedObjectsUnit'),
                updatedColors: appliedInfo.count,
                swatchRenameSkippedCount: spotRenameSkippedCount,
                showAutoBlackOverprintNotice: autoBlackOverprintState.colorApplied,
                cacheHitRate: formatPercent(cacheHitCount, resultCacheLookupCount),
                processingTime: "",
                skippedCount: finalSkippedItems.length,
                ignoredCount: ignoredSwatchRules ? ignoredSwatchRules.ignoredCount : 0,
                ignoredSwatches: collectIgnoredSwatches(ignoredSwatchRules),
                skippedMessage: "",
                skippedDetails: skippedDetails
            };
        } catch (e) {
            if (isUserCancelledError(e)) {
                cancelled = true;
            } else {
                throw e;
            }
        } finally {
            cleanupStartMs = nowMs();
            // 結果表示で必要な件数・未適用対象は取得済み。大きな作業一覧への参照を外す。
            if (stats) stats.items = null;
            stats = null;
            cleanupAfterRun();
            cleanupEndMs = nowMs();
        }
        if (cancelled) return;

        var selectionStartMs = nowMs();
        if (opt.selectSkippedObjects) {
            var selectedSkippedCount = finalSkippedItems.length > 0 ? selectItems(doc, finalSkippedItems) : 0;
            if (finalSkippedItems.length === 0) {
                clearSelection(doc);
            } else if (selectedSkippedCount < finalSkippedItems.length) {
                completionInfo.skippedMessage = uiFormat('skippedObjectsPartiallySelected', {
                    selected: selectedSkippedCount,
                    total: finalSkippedItems.length
                });
            } else {
                completionInfo.skippedMessage = uiText('skippedObjectsSelected');
            }
        }

        var selectionEndMs = nowMs();
        totalSec = (selectionEndMs - t0) / 1000.0;
        completionInfo.processingTime = formatCompletionSeconds(totalSec);
        completionInfo.processingTimeHelp = uiFormat('processingTimeBreakdown', {
            conversion: formatCompletionSeconds((conversionEndMs - t0) / 1000.0),
            cleanup: formatCompletionSeconds((cleanupEndMs - cleanupStartMs) / 1000.0),
            selection: formatCompletionSeconds((selectionEndMs - selectionStartMs) / 1000.0)
        });

        // 実行結果をダイアログ表示
        showCompletionDialog(completionInfo);
    })();
