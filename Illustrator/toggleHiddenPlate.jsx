#target "illustrator"

/*
SCRIPTMETA-BEGIN
Script-ID=org.iwashi.IwashiKit_ToggleHiddenPlate
Meta-Default-language=ja
Version=1.0.0
Name=非表示の分版を一時表示
Name[en]=Temporarily Show Hidden Separation Plates
Tags=分版プレビュー,特色,オーバープリント,separations,overprint
Author=Murakami Yoshiteru
Target-App=Illustrator
Description-BEGIN
[ja]
IwashiKit を使い、現在の CMYK ドキュメントで非表示の版を一時的に表示します。同じウィンドウで再実行すると、表示した版を非表示に戻します。
[en]
Uses IwashiKit to show the hidden separation plates in the current CMYK document. Run it again in the same window to hide those plates.
Description-END
SCRIPTMETA-END
*/

(function () {
    var title = "非表示の分版を一時表示";
    var stateKey = "org.iwashi.IwashiKit_ToggleHiddenPlate.plateVisibility";
    var states = $.global[stateKey] || [];

    function contains(items, item) {
        for (var i = 0; i < items.length; i++) {
            if (items[i] === item) return true;
        }
        return false;
    }

    function removeState(index) {
        states.splice(index, 1);
        if (!states.length) delete $.global[stateKey];
    }

    function findState(document, view) {
        var index = -1;
        for (var i = 0; i < states.length; i++) {
            var state = states[i];
            if (!contains(app.documents, state.document) || !contains(state.document.views, state.view)) {
                removeState(i);
                i--;
            } else if (state.document === document && state.view === view) {
                index = i;
            }
        }
        return index;
    }

    function request(selector, input) {
        var response = app.sendScriptMessage("IwashiKit", selector, input);
        if (typeof response !== "string" || !response) throw new Error("error:noResponse");
        if (response.indexOf("error:") === 0) throw new Error(response);

        var rows = response.split("\n");
        if (rows.shift() !== "schemaVersion\t1") throw new Error("error:invalidPlateResponse");
        return rows;
    }

    function plateIDsToChange(savedIDs) {
        var rows = request("listSeparationPlates", "");
        var ids = [];
        for (var i = 0; i < rows.length; i++) {
            if (!rows[i]) continue;
            var fields = rows[i].split("\t");
            if (fields.length !== 6 || fields[0] !== "plate" || !fields[1] ||
                (fields[4] !== "on" && fields[4] !== "off")) {
                throw new Error("error:invalidPlateResponse");
            }

            var id = fields[1];
            var visible = fields[4] === "on";
            if (savedIDs ? visible && contains(savedIDs, id) : !visible) ids.push(id);
        }
        return ids;
    }

    try {
        if (!app.documents.length) {
            delete $.global[stateKey];
            throw new Error("error:noDocument");
        }

        var document = app.activeDocument;
        var view = document.activeView;
        if (!view) throw new Error("error:noActiveView");

        var index = findState(document, view);
        var restoring = index !== -1;
        var ids = plateIDsToChange(restoring ? states[index].ids : null);
        if (!restoring) {
            if (!ids.length) return;
            index = states.length;
            states.push({ document: document, view: view, ids: ids });
            $.global[stateKey] = states;
        }

        try {
            if (ids.length) request("toggleSeparationPlates", ids.join("\n"));
        } catch (error) {
            // ロールバックに失敗した場合は、次回の実行で復元できるよう記録を残します。
            if (!restoring && String(error.message).indexOf("error:plateRollback:") !== 0) {
                removeState(index);
            }
            throw error;
        }

        if (restoring) removeState(index);
        if (ids.length) app.redraw();
    } catch (error) {
        var messages = {
            "error:noDocument": "CMYK ドキュメントを開いてください。",
            "error:requiresCMYK": "分版プレビューを使用するには CMYK ドキュメントが必要です。",
            "error:noActiveView": "ドキュメントのウィンドウを選択してください。",
            "error:overprintPreviewUnavailable": "オーバープリントプレビューをオンにできませんでした。",
            "error:noResponse": "IwashiKit から応答がありません。IwashiKit.aip の導入を確認してください。",
            "error:unknownSelector": "分版一覧と複数版の切り替えに対応した IwashiKit を使用してください。",
            "error:invalidPlateResponse": "IwashiKit からの分版情報を読み取れませんでした。"
        };
        alert(messages[error.message] || ("分版の表示を切り替えられませんでした。\n" + error.message), title);
    }
}());
