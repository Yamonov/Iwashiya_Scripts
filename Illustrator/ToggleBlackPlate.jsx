#target "illustrator"

/*
SCRIPTMETA-BEGIN
Script-ID=org.iwashi.IwashiKit_ToggleBlackPlate
Meta-Default-language=ja
Version=1.0.0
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
    var title = "分版プレビューの K 版を切り替え";
    var result;

    try {
        result = app.sendScriptMessage("IwashiKit", "toggleBlackPlate", "");
        if (!result) {
            throw new Error("IwashiKit から応答がありません。");
        }
    } catch (error) {
        alert("IwashiKit を呼び出せませんでした。IwashiKit.aip の導入を確認してください。\n" + error, title);
        return;
    }

    if (result === "on" || result === "off") {
        app.redraw();
        return;
    }

    var messages = {
        "error:noDocument": "CMYK ドキュメントを開いてください。",
        "error:requiresCMYK": "分版プレビューを使用するには CMYK ドキュメントが必要です。",
        "error:noActiveView": "ドキュメントのウィンドウを選択してください。",
        "error:overprintPreviewOff": "「表示」メニューでオーバープリントプレビューをオンにしてください。",
        "error:overprintPreviewUnavailable": "オーバープリントプレビューをオンにできませんでした。",
        "error:blackPlateUnchanged": "K 版の表示を切り替えられませんでした。"
    };
    alert(messages[result] || ("IwashiKit で K 版を切り替えられませんでした。\n" + result), title);
}());
