#target "illustrator"

/*
SCRIPTMETA-BEGIN
Script-ID=org.iwashi.IwashiKit_ToggleBlackPlate
Meta-Default-language=ja
Version=1.0.1
Name=分版プレビューのK版を切り替え
Name[en]=Toggle the Black Plate in Separations Preview
Tags=分版プレビュー,墨版,separations,overprint,Black
Author=Murakami Yoshiteru
Target-App=Illustrator
Description-BEGIN
[ja]
IwashiKit を使い、現在の CMYK ドキュメントの K 版を表示・非表示に切り替えます。
[en]
Uses IwashiKit to toggle the black plate in the current CMYK document.
Description-END
SCRIPTMETA-END
*/

(function () {
    var locale = currentLocaleCode();
    var title = uiText("分版プレビューの K 版を切り替え", "Toggle the Black Plate in Separations Preview");
    var result;

    function currentLocaleCode() {
        var rawLocale = "";
        try {
            rawLocale = $.locale;
        } catch (e) {
            rawLocale = "";
        }
        if (!rawLocale) {
            try {
                rawLocale = app.locale;
            } catch (e2) {
                return "ja";
            }
        }
        rawLocale = String(rawLocale || "").toLowerCase();
        return rawLocale.indexOf("en") === 0 || rawLocale.indexOf("english") !== -1 ? "en" : "ja";
    }

    function uiText(japanese, english) {
        return locale === "en" ? english : japanese;
    }

    try {
        result = app.sendScriptMessage("IwashiKit", "toggleBlackPlate", "");
        if (!result) {
            throw new Error(uiText("IwashiKit から応答がありません。", "IwashiKit did not respond."));
        }
    } catch (error) {
        alert(uiText(
            "IwashiKit を呼び出せませんでした。IwashiKit.aip の導入を確認してください。",
            "Could not call IwashiKit. Check that IwashiKit.aip is installed."
        ) + "\n" + error, title);
        return;
    }

    if (result === "on" || result === "off") {
        app.redraw();
        return;
    }

    var messages = {
        "error:noDocument": uiText("CMYK ドキュメントを開いてください。", "Open a CMYK document."),
        "error:requiresCMYK": uiText(
            "分版プレビューを使用するには CMYK ドキュメントが必要です。",
            "Separations Preview requires a CMYK document."
        ),
        "error:noActiveView": uiText("ドキュメントのウィンドウを選択してください。", "Select a document window."),
        "error:overprintPreviewOff": uiText(
            "「表示」メニューでオーバープリントプレビューをオンにしてください。",
            "Choose View > Overprint Preview to turn it on."
        ),
        "error:overprintPreviewUnavailable": uiText(
            "オーバープリントプレビューをオンにできませんでした。",
            "Could not turn on Overprint Preview."
        ),
        "error:blackPlateUnchanged": uiText(
            "K 版の表示を切り替えられませんでした。",
            "Could not change the visibility of the black plate."
        )
    };
    var message = messages.hasOwnProperty(result) ? messages[result] : uiText(
        "IwashiKit で K 版を切り替えられませんでした。",
        "IwashiKit could not change the visibility of the black plate."
    ) + "\n" + result;
    alert(message, title);
}());
