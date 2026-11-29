(*
SCRIPTMETA-BEGIN
Script-ID=org.iwashi.BridgeFileAssociations
Meta-Default-language=ja
Name=Bridgeの関連付けを変更
Name[en]=Change Adobe Bridge File Associations
Author=Murakami Yoshiteru
Version=1.0.0
Meta-URL=https://github.com/Yamonov/Iwashiya_Scripts/tree/main/Finder
Release-Date=2026-11-29
Target-App=Bridge
Min-Target-Version=16.0.0
Tags=Bridge,ファイル関連付け,file associations,Photoshop,Illustrator,InDesign,EPS,macOS
Description-BEGIN
[ja]
Adobe Bridge 2026以降のファイル関連付けを、選択したアプリへ一括変更します。
毎回Bridge同梱のデフォルトXMLを元に生成し、未チェックのグループは既定の関連付けになります。
Illustrator・InDesignは任意のアプリを指定でき、EPS系をPhotoshopで開く設定も選べます。
Bridgeが起動中なら確認後に通常終了し、終了後のXMLを1世代バックアップしてから更新します。Bridgeは再起動しません。
選択内容は記憶しません。
[en]
Changes file associations in Adobe Bridge 2026 or later to the selected applications.
Always generates settings from the default XML bundled with Bridge; unchecked groups retain the default associations.
Supports custom applications for the Illustrator and InDesign groups and an option to open EPS files with Photoshop.
If Bridge is running, asks for confirmation, quits it normally, and backs up the current XML before updating it. Does not restart Bridge.
Does not remember selections.
Description-END
SCRIPTMETA-END
*)

use AppleScript version "2.7"
use framework "Foundation"
use framework "AppKit"
use framework "UniformTypeIdentifiers"
use scripting additions

property settingsFileName : "AdobeBridgeOpenerPreferences.xml"
property backupFileName : "AdobeBridgeOpenerPreferences_bak.xml"
property familyNames : {"Photoshop", "Illustrator", "InDesign"}
property familyBundleIDs : {"com.adobe.Photoshop", "com.adobe.illustrator", "com.adobe.InDesign"}
property bridgeQuitWaitSeconds : 30
property editorWindow : missing value
property editorCheckboxes : {}
property editorPopups : {}
property editorAppButtons : {}
property editorEPSPhotoshopCheckbox : missing value
property editorAppLists : {}
property editorSelectionResult : missing value

on run
	if (current application's NSThread's isMainThread()) as boolean then
		my runEditorOnMainThread:(missing value)
	else
		my performSelectorOnMainThread:"runEditorOnMainThread:" withObject:(missing value) waitUntilDone:true
	end if
end run

on runEditorOnMainThread:unused
	try
		my runEditor()
	on error errorMessage number errorNumber
		if errorNumber is not -128 then my showMessage("処理を完了できませんでした。", errorMessage & "（" & errorNumber & "）", 2)
	end try
end runEditorOnMainThread:

on runEditor()
	set selectedBridge to my chooseBridge(my eligibleBridgeApplications())
	if selectedBridge is missing value then return
	set defaultPath to (appPath of selectedBridge) & "/Contents/Resources/xml/" & settingsFileName
	set defaultData to my readData(defaultPath)
	set defaultText to current application's NSString's alloc()'s initWithData:defaultData encoding:(current application's NSUTF8StringEncoding)
	if defaultText is missing value then error "Bridgeの既定XMLをUTF-8として読み込めません。"
	my validateOpenerText(defaultText as text)
	set settingsDirectory to my bridgeSettingsDirectory(selectedBridge)
	set settingsPath to settingsDirectory & settingsFileName
	set applicationLists to {}
	repeat with bid in familyBundleIDs
		set end of applicationLists to my discoverApplications(contents of bid)
	end repeat
	set editorResult to my showEditor(selectedBridge, applicationLists, settingsPath)
	if editorResult is missing value then return
	-- ユーザー用XMLを生成元として読み込まない。ここでは必ず既定XMLを使用する。
	set updateResult to my updateText(defaultText as text, selectedEdits of editorResult, epsPhotoshop of editorResult, epsApplication of editorResult)
	set generatedData to (current application's NSString's stringWithString:(updatedText of updateResult))'s dataUsingEncoding:(current application's NSUTF8StringEncoding)
	set saveResult to my applyConfiguration(selectedBridge, generatedData, settingsDirectory)
	if saveResult is missing value then return
	if not (didWrite of saveResult) then
		my showMessage("変更の必要はありません。", "生成結果と現在のXMLは同じです。バックアップは更新していません。", 0)
		return
	end if
	set resultMessage to (appTitle of selectedBridge) & return & "保存先: " & settingsPath & return & return & (changeSummary of updateResult)
	if hadPrevious of saveResult then
		set resultMessage to resultMessage & return & return & "バックアップ: " & (backupPath of saveResult)
	else
		set resultMessage to resultMessage & return & return & "新規作成のためバックアップはありません。"
	end if
	my showMessage("Bridgeの設定XMLを保存しました。", resultMessage, 0)
end runEditor

on eligibleBridgeApplications()
	set eligibleApps to {}
	repeat with candidate in my discoverApplications("com.adobe.bridge")
		set versionParts to ((current application's NSString's stringWithString:(appVersion of candidate))'s componentsSeparatedByString:".")
		set majorNumber to (versionParts's firstObject()'s integerValue()) as integer
		if majorNumber ≥ 16 and my matchesPattern(appTitle of candidate, "^Adobe Bridge [0-9]{4}$") then set end of eligibleApps to contents of candidate
	end repeat
	return eligibleApps
end eligibleBridgeApplications

on chooseBridge(bridgeApps)
	if bridgeApps is {} then error "Bridge 2026以降の正式版が見つかりません。"
	if (count bridgeApps) is 1 then return item 1 of bridgeApps
	set labels to {}
	repeat with candidate in bridgeApps
		set end of labels to appLabel of candidate
	end repeat
	set chosenLabels to choose from list labels with title "Bridgeの関連付けを変更" with prompt "設定を変更するBridgeを選択してください。" OK button name "選択" cancel button name "キャンセル" without multiple selections allowed and empty selection allowed
	if chosenLabels is false then return missing value
	repeat with i from 1 to count labels
		if item i of labels is item 1 of chosenLabels then return item i of bridgeApps
	end repeat
	error "選択したBridgeを取得できません。"
end chooseBridge

on bridgeSettingsDirectory(selectedBridge)
	set bridgeYear to (last word of (appTitle of selectedBridge)) as integer
	if bridgeYear < 2026 then error "Bridge 2026以降を選択してください。"
	return (POSIX path of (path to application support from user domain)) & "Adobe/Bridge " & bridgeYear & "/"
end bridgeSettingsDirectory

on applyConfiguration(selectedBridge, generatedData, settingsDirectory)
	try
		set runningApps to my runningBridgeInstances(selectedBridge)
		if runningApps is not {} then
			if not my confirmBridgeQuit() then return missing value
			my quitBridgeAndWait(runningApps)
		end if
		if my runningBridgeInstances(selectedBridge) is not {} then error "Bridgeが起動したため、書き換えを中止しました。"
		return my replaceConfigurationFile(generatedData, settingsDirectory)
	on error errorMessage number errorNumber
		error "設定XMLの変更を中止しました。元のXMLは変更していません。" & return & errorMessage number errorNumber
	end try
end applyConfiguration

on replaceConfigurationFile(generatedData, settingsDirectory)
	set targetPath to settingsDirectory & settingsFileName
	set backupFilePath to settingsDirectory & backupFileName
	set hadPreviousFile to (current application's NSFileManager's defaultManager()'s fileExistsAtPath:targetPath) as boolean
	-- 終了時にBridge自身が書き出した内容を含め、終了完了後のXMLを読み込む。
	if hadPreviousFile then
		set previousData to my readData(targetPath)
		if (previousData's isEqualToData:generatedData) as boolean then return {didWrite:false, hadPrevious:true, backupPath:backupFilePath}
		my writeData(previousData, backupFilePath)
	else
		my ensureDirectory(settingsDirectory)
	end if
	-- バックアップ成功後に、完成したファイルへ原子的に置き換える。
	my writeData(generatedData, targetPath)
	return {didWrite:true, hadPrevious:hadPreviousFile, backupPath:backupFilePath}
end replaceConfigurationFile

on confirmBridgeQuit()
	set alertDialog to current application's NSAlert's alloc()'s init()
	alertDialog's setMessageText:"Bridgeを終了して設定変更します。"
	alertDialog's setInformativeText:"設定変更後もBridgeは終了したままになります。"
	alertDialog's addButtonWithTitle:"OK"
	alertDialog's addButtonWithTitle:"キャンセル"
	return (alertDialog's runModal() as integer) is 1000
end confirmBridgeQuit

on runningBridgeInstances(selectedBridge)
	set targetPath to (current application's NSString's stringWithString:(appPath of selectedBridge))'s stringByResolvingSymlinksInPath()
	set foundApps to {}
	repeat with runningApp in current application's NSWorkspace's sharedWorkspace()'s runningApplications()
		set runningURL to runningApp's bundleURL()
		if runningURL is not missing value then
			set runningPath to runningURL's |path|()'s stringByResolvingSymlinksInPath()
			if runningPath as text is targetPath as text and not (runningApp's isTerminated() as boolean) then set end of foundApps to contents of runningApp
		end if
	end repeat
	return foundApps
end runningBridgeInstances

on quitBridgeAndWait(runningApps)
	repeat with runningApp in runningApps
		if not (runningApp's isTerminated() as boolean) then
			set sentRequest to runningApp's terminate() as boolean
			if not sentRequest and not (runningApp's isTerminated() as boolean) then error "Bridgeに通常の終了を要求できませんでした。"
		end if
	end repeat
	set deadline to current application's NSDate's dateWithTimeIntervalSinceNow:bridgeQuitWaitSeconds
	repeat
		set allStopped to true
		repeat with runningApp in runningApps
			if not (runningApp's isTerminated() as boolean) then set allStopped to false
		end repeat
		if allStopped then return
		if (deadline's timeIntervalSinceNow() as real) ≤ 0 then error "Bridgeの終了が完了しませんでした。終了がキャンセルされた場合も、設定は変更しません。"
		my runApplicationEvents()
	end repeat
end quitBridgeAndWait

on runApplicationEvents()
	current application's NSRunLoop's currentRunLoop()'s runUntilDate:(current application's NSDate's dateWithTimeIntervalSinceNow:0.1)
end runApplicationEvents

on ensureDirectory(directoryPath)
	set {didCreate, createError} to current application's NSFileManager's defaultManager()'s createDirectoryAtPath:directoryPath withIntermediateDirectories:true attributes:(missing value) |error|:(reference)
	if not (didCreate as boolean) then error "フォルダを作成できません。" & return & directoryPath & return & (createError's localizedDescription() as text)
end ensureDirectory

on discoverApplications(requiredBundleID)
	-- 候補の収集と並べ替えを担当し、アプリ情報の取得は共通ハンドラへ任せる。
	set candidatePaths to current application's NSMutableSet's |set|()
	set registeredURLs to current application's NSWorkspace's sharedWorkspace()'s URLsForApplicationsWithBundleIdentifier:requiredBundleID
	if registeredURLs is not missing value then
		repeat with appURL in registeredURLs
			(candidatePaths's addObject:((appURL's |path|()) as text))
		end repeat
	end if
	try
		set spotlightResult to do shell script "/usr/bin/mdfind " & quoted form of ("kMDItemCFBundleIdentifier == '" & requiredBundleID & "'")
		if spotlightResult is not "" then
			repeat with foundPath in paragraphs of spotlightResult
				(candidatePaths's addObject:(contents of foundPath))
			end repeat
		end if
	end try
	set nestedAppExpression to my regexFor("(?i)\\.app/Contents/")
	set rows to current application's NSMutableArray's array()
	repeat with foundPath in candidatePaths's allObjects()
		set candidate to missing value
		if not my expressionMatches(foundPath as text, nestedAppExpression) then
			try
				set candidate to my applicationRecordForPath(foundPath as text)
			end try
		end if
		if candidate is not missing value then
			if appBundleID of candidate is requiredBundleID then
				set row to (current application's NSDictionary's dictionaryWithObjects:{appPath of candidate, appTitle of candidate, appVersion of candidate, appLabel of candidate, appBundleID of candidate} forKeys:{"appPath", "appTitle", "appVersion", "appLabel", "appBundleID"})
				(rows's addObject:row)
			end if
		end if
	end repeat
	set versionSort to current application's NSSortDescriptor's sortDescriptorWithKey:"appVersion" ascending:false selector:"localizedStandardCompare:"
	set pathSort to current application's NSSortDescriptor's sortDescriptorWithKey:"appPath" ascending:true selector:"localizedStandardCompare:"
	rows's sortUsingDescriptors:{versionSort, pathSort}
	set candidates to {}
	repeat with row in rows
		set end of candidates to {appPath:(row's objectForKey:"appPath") as text, appTitle:(row's objectForKey:"appTitle") as text, appVersion:(row's objectForKey:"appVersion") as text, appLabel:(row's objectForKey:"appLabel") as text, appBundleID:(row's objectForKey:"appBundleID") as text}
	end repeat
	return candidates
end discoverApplications

on showEditor(selectedBridge, applicationLists, settingsPath)
	set editorCheckboxes to {}
	set editorPopups to {}
	set editorAppButtons to {}
	copy applicationLists to editorAppLists
	set editorSelectionResult to missing value
	try
		set editorWindow to current application's NSWindow's alloc()'s initWithContentRect:{{0, 0}, {680, 330}} styleMask:7 backing:(current application's NSBackingStoreBuffered) defer:false
		editorWindow's setTitle:((appTitle of selectedBridge) & "の関連付け")
		editorWindow's setReleasedWhenClosed:false
		editorWindow's setDelegate:me
		set contentView to editorWindow's contentView()
		my addEditorLabel(contentView, "毎回デフォルトXMLを元に作成します。既存の独自設定は引き継ぎません。", {{20, 292}, {640, 24}}, 12)
		my addEditorLabel(contentView, "チェックなしのグループは、既定の関連付けになります。", {{20, 266}, {640, 22}}, 12)
		repeat with i from 1 to 3
			set y to 218 - (i - 1) * 44
			set checkbox to my makeCheckbox(item i of familyNames, {{20, y}, {140, 26}}, "editorCheckboxChanged:")
			(contentView's addSubview:checkbox)
			set popupWidth to 490
			if i > 1 then set popupWidth to 350
			set popup to (current application's NSPopUpButton's alloc()'s initWithFrame:{{170, y}, {popupWidth, 26}} pullsDown:false)
			(popup's setAccessibilityLabel:((item i of familyNames) & "グループを開くアプリ"))
			(popup's setEnabled:false)
			set groupApps to item i of editorAppLists
			my populateApplicationPopup(popup, groupApps, "")
			if groupApps is {} and i is 1 then (checkbox's setEnabled:false)
			(contentView's addSubview:popup)
			set end of editorCheckboxes to checkbox
			set end of editorPopups to popup
			if i > 1 then
				set appButton to my makePushButton("別のアプリを選択…", {{530, y - 2}, {130, 30}}, "chooseFamilyApplication:")
				(appButton's setTag:i)
				(appButton's setEnabled:false)
				(contentView's addSubview:appButton)
				set end of editorAppButtons to appButton
			else
				set end of editorAppButtons to missing value
			end if
		end repeat
		set editorEPSPhotoshopCheckbox to my makeCheckbox("epsをPhotoshopで開く", {{20, 90}, {265, 26}}, "editorCheckboxChanged:")
		if item 1 of editorAppLists is {} then editorEPSPhotoshopCheckbox's setEnabled:false
		contentView's addSubview:editorEPSPhotoshopCheckbox
		my addEditorLabel(contentView, "上のPhotoshop欄で選んだバージョンを使用", {{290, 92}, {370, 22}}, 11)
		my addEditorLabel(contentView, "保存先: " & settingsPath, {{20, 52}, {640, 20}}, 11)
		set cancelButton to my makePushButton("キャンセル", {{450, 7}, {110, 32}}, "cancelEditor:")
		cancelButton's setKeyEquivalent:(character id 27)
		contentView's addSubview:cancelButton
		set okButton to my makePushButton("OK", {{570, 7}, {90, 32}}, "confirmEditor:")
		okButton's setKeyEquivalent:(character id 13)
		contentView's addSubview:okButton
		editorWindow's |center|()
		editorWindow's makeKeyAndOrderFront:(missing value)
		current application's NSApplication's sharedApplication()'s runModalForWindow:editorWindow
		set selectedResult to editorSelectionResult
		my closeEditorWindow()
		return selectedResult
	on error errorMessage number errorNumber
		my closeEditorWindow()
		error errorMessage number errorNumber
	end try
end showEditor

on makeCheckbox(titleText, controlFrame, actionName)
	set checkbox to current application's NSButton's alloc()'s initWithFrame:controlFrame
	checkbox's setButtonType:3
	checkbox's setTitle:titleText
	checkbox's setState:0
	checkbox's setTarget:me
	checkbox's setAction:actionName
	return checkbox
end makeCheckbox

on makePushButton(titleText, controlFrame, actionName)
	set pushButton to current application's NSButton's alloc()'s initWithFrame:controlFrame
	pushButton's setTitle:titleText
	pushButton's setBezelStyle:1
	pushButton's setTarget:me
	pushButton's setAction:actionName
	return pushButton
end makePushButton

on populateApplicationPopup(popup, apps, selectedPath)
	popup's removeAllItems()
	if apps is {} then
		set menuItem to current application's NSMenuItem's alloc()'s initWithTitle:"アプリ未指定" action:(missing value) keyEquivalent:""
		popup's |menu|()'s addItem:menuItem
		return
	end if
	set preferredIndex to 0
	repeat with i from 1 to count apps
		set candidate to item i of apps
		-- NSPopUpButtonのaddItemWithTitle:は重複名をまとめるため使用しない。
		set menuItem to (current application's NSMenuItem's alloc()'s initWithTitle:(my applicationChoiceTitle(candidate)) action:(missing value) keyEquivalent:"")
		(menuItem's setRepresentedObject:(appPath of candidate))
		(menuItem's setToolTip:(appPath of candidate))
		(popup's |menu|()'s addItem:menuItem)
		if appPath of candidate is selectedPath then set preferredIndex to i - 1
	end repeat
	popup's selectItemAtIndex:preferredIndex
end populateApplicationPopup

on selectedApplicationPath(popup)
	set selectedItem to popup's selectedItem()
	if selectedItem is missing value then return ""
	set representedPath to selectedItem's representedObject()
	if representedPath is missing value then return ""
	return representedPath as text
end selectedApplicationPath

on addEditorLabel(contentView, labelText, labelFrame, fontSize)
	set labelControl to current application's NSTextField's labelWithString:labelText
	labelControl's setFrame:labelFrame
	labelControl's setFont:(current application's NSFont's systemFontOfSize:fontSize)
	contentView's addSubview:labelControl
end addEditorLabel

on editorCheckboxChanged:sender
	my refreshEditorEnabledStates()
end editorCheckboxChanged:

on refreshEditorEnabledStates()
	repeat with i from 1 to 3
		set checkbox to item i of editorCheckboxes
		set enabledState to (checkbox's state() as integer) is 1
		if i is 1 and (editorEPSPhotoshopCheckbox's state() as integer) is 1 then set enabledState to true
		((item i of editorPopups)'s setEnabled:(enabledState and (item i of editorAppLists is not {})))
		if i > 1 then ((item i of editorAppButtons)'s setEnabled:enabledState)
	end repeat
end refreshEditorEnabledStates

on chooseFamilyApplication:sender
	try
		set rowIndex to sender's tag() as integer
		set chosenApp to my chooseApplicationRecord("このグループを開くアプリを選択してください。")
		if chosenApp is missing value then return
		set groupApps to item rowIndex of editorAppLists
		set appIndex to my indexOfApplication(groupApps, appPath of chosenApp)
		if appIndex is 0 then
			set end of groupApps to chosenApp
		else
			set item appIndex of groupApps to chosenApp
		end if
		set item rowIndex of editorAppLists to groupApps
		my populateApplicationPopup(item rowIndex of editorPopups, groupApps, appPath of chosenApp)
		my refreshEditorEnabledStates()
	on error errorMessage
		my showMessage("アプリを選択できませんでした。", errorMessage, 1)
	end try
end chooseFamilyApplication:

on chooseApplicationRecord(promptText)
	set panel to current application's NSOpenPanel's openPanel()
	panel's setMessage:promptText
	panel's setPrompt:"選択"
	panel's setCanChooseFiles:true
	panel's setCanChooseDirectories:false
	panel's setTreatsFilePackagesAsDirectories:false
	panel's setAllowsMultipleSelection:false
	panel's setAllowedContentTypes:{current application's UTTypeApplicationBundle}
	panel's setDirectoryURL:(current application's NSURL's fileURLWithPath:"/Applications")
	if (panel's runModal() as integer) is not 1 then return missing value
	return my applicationRecordForPath(panel's |URL|()'s |path|() as text)
end chooseApplicationRecord

on applicationRecordForPath(applicationPath)
	set normalizedPath to ((current application's NSString's stringWithString:applicationPath)'s stringByStandardizingPath()) as text
	if not ((current application's NSFileManager's defaultManager()'s fileExistsAtPath:normalizedPath) as boolean) then error "アプリが見つかりません。" & return & normalizedPath
	set bundleObject to current application's NSBundle's bundleWithPath:normalizedPath
	if bundleObject is missing value then error "アプリの情報を読み込めません。" & return & normalizedPath
	set foundID to bundleObject's bundleIdentifier()
	if foundID is missing value then error "アプリのbundle IDを取得できません。" & return & normalizedPath
	set titleText to ((current application's NSString's stringWithString:normalizedPath)'s lastPathComponent()'s stringByDeletingPathExtension()) as text
	if titleText is "Adobe Illustrator" then
		set parentName to ((current application's NSString's stringWithString:normalizedPath)'s stringByDeletingLastPathComponent()'s lastPathComponent()) as text
		if parentName starts with "Adobe Illustrator " then set titleText to parentName
	end if
	set foundVersion to bundleObject's objectForInfoDictionaryKey:"CFBundleShortVersionString"
	if foundVersion is missing value then set foundVersion to ""
	set appRecord to {appPath:normalizedPath, appTitle:titleText, appVersion:foundVersion as text, appBundleID:foundID as text, appLabel:""}
	set appLabel of appRecord to (my applicationChoiceTitle(appRecord)) & "  —  " & normalizedPath
	return appRecord
end applicationRecordForPath

on applicationChoiceTitle(appRecord)
	if appVersion of appRecord is "" then return appTitle of appRecord
	return (appTitle of appRecord) & "  " & (appVersion of appRecord)
end applicationChoiceTitle

on indexOfApplication(apps, applicationPath)
	repeat with i from 1 to count apps
		if appPath of item i of apps is applicationPath then return i
	end repeat
	return 0
end indexOfApplication

on selectedEditorApplication(rowIndex)
	set popup to item rowIndex of editorPopups
	set applicationPath to my selectedApplicationPath(popup)
	if applicationPath is "" then error (item rowIndex of familyNames) & "グループを開くアプリを選択してください。"
	return my applicationRecordForPath(applicationPath)
end selectedEditorApplication

on confirmEditor:sender
	try
		set edits to {}
		set photoshopApp to missing value
		repeat with i from 1 to 3
			if ((item i of editorCheckboxes)'s state() as integer) is 1 then
				set chosenApp to my selectedEditorApplication(i)
				if i is 1 then set photoshopApp to chosenApp
				set end of edits to {familyIndex:i, selectedApplication:chosenApp}
			end if
		end repeat
		set epsEnabled to (editorEPSPhotoshopCheckbox's state() as integer) is 1
		set epsApp to missing value
		if epsEnabled then
			if photoshopApp is missing value then set photoshopApp to my selectedEditorApplication(1)
			set epsApp to photoshopApp
		end if
		-- 全てオフでのOKも有効。既定XMLそのものへ戻す操作として扱う。
		set editorSelectionResult to {selectedEdits:edits, epsPhotoshop:epsEnabled, epsApplication:epsApp}
		current application's NSApplication's sharedApplication()'s stopModalWithCode:1
	on error errorMessage
		my showMessage("入力内容を確認してください。", errorMessage, 1)
	end try
end confirmEditor:

on cancelEditor:sender
	set editorSelectionResult to missing value
	current application's NSApplication's sharedApplication()'s stopModalWithCode:0
end cancelEditor:

on windowShouldClose:sender
	my cancelEditor:sender
	return true
end windowShouldClose:

on closeEditorWindow()
	if editorWindow is not missing value then
		editorWindow's setDelegate:(missing value)
		editorWindow's orderOut:(missing value)
		editorWindow's |close|()
	end if
	set editorWindow to missing value
	set editorCheckboxes to {}
	set editorPopups to {}
	set editorAppButtons to {}
	set editorEPSPhotoshopCheckbox to missing value
	set editorAppLists to {}
	set editorSelectionResult to missing value
end closeEditorWindow

on prepareOpenerExpressions()
	-- 正規表現はXML処理1回の間だけ共有する。実行間の保存やグローバルキャッシュは使わない。
	set itemRegex to my regexFor("<item\\b[^>]*>")
	set attributeMap to current application's NSMutableDictionary's dictionary()
	repeat with attributeName in {"app_name", "app_path", "extensions"}
		set attributeName to contents of attributeName
		set patternText to "\\s" & attributeName & "\\s*=\\s*([\"'])(.*?)\\1"
		(attributeMap's setObject:(my regexFor(patternText)) forKey:attributeName)
	end repeat
	set familyPatterns to {}
	repeat with i from 1 to 3
		set patternText to "(?i)^(?:Adobe\\s+)?" & (item i of familyNames) & "(?:\\s+(?:[0-9][0-9.]*|CC|CS[0-9]+|\\(Beta\\)|\\(Prerelease\\)))*$"
		set end of familyPatterns to my regexFor(patternText)
	end repeat
	set closeRegex to my regexFor("\\s*/?>$")
	return {itemExpression:itemRegex, attributeExpressions:attributeMap, familyExpressions:familyPatterns, itemEndExpression:closeRegex}
end prepareOpenerExpressions

on familyForName(nameText, expressionSet)
	-- 既定XMLで使われる名前は直接比較する。従来受け付けていた表記も共通の式で確認する。
	repeat with i from 1 to 3
		if nameText is item i of familyNames then return i
	end repeat
	repeat with i from 1 to 3
		if my expressionMatches(nameText, item i of familyExpressions of expressionSet) then return i
	end repeat
	return 0
end familyForName

on isEPSItem(itemText, expressionSet)
	set extensionText to ((current application's NSString's stringWithString:(my attributeValue(itemText, "extensions", expressionSet)))'s lowercaseString()) as text
	repeat with tokenText in my whitespaceTokens(extensionText)
		if contents of tokenText is in {"eps", "epsf", "epsp", "ai3", "ai4", "ai5", "ai6", "ai7", "ai8"} then return true
	end repeat
	return false
end isEPSItem

on updateText(defaultText, edits, epsEnabled, epsApp)
	my validateOpenerText(defaultText)
	set nsSource to current application's NSString's stringWithString:defaultText
	set expressionSet to my prepareOpenerExpressions()
	set itemRegex to itemExpression of expressionSet
	set itemMatches to itemRegex's matchesInString:nsSource options:0 range:{0, nsSource's |length|()}
	set mutableText to current application's NSMutableString's stringWithString:defaultText
	set changedCounts to {0, 0, 0}
	set epsCount to 0
	set expectedAssignments to {}
	repeat with matchIndex from (itemMatches's |count|() as integer) to 1 by -1
		set itemMatch to (itemMatches's objectAtIndex:(matchIndex - 1))
		set itemRange to itemMatch's range()
		set itemText to (nsSource's substringWithRange:itemRange) as text
		set chosenApp to missing value
		if epsEnabled and my isEPSItem(itemText, expressionSet) then
			if epsApp is missing value then error "EPSを開くPhotoshopが指定されていません。"
			set chosenApp to epsApp
			set epsCount to epsCount + 1
		else
			set groupNumber to my familyForName(my attributeValue(itemText, "app_name", expressionSet), expressionSet)
			repeat with editSpec in edits
				if familyIndex of editSpec is groupNumber then
					set chosenApp to selectedApplication of editSpec
					set item groupNumber of changedCounts to (item groupNumber of changedCounts) + 1
					exit repeat
				end if
			end repeat
		end if
		if chosenApp is not missing value then
			set targetName to appTitle of chosenApp
			if appVersion of chosenApp is not "" then set targetName to targetName & " " & (appVersion of chosenApp)
			set changedItem to my setAttribute(itemText, "app_name", targetName, expressionSet)
			set changedItem to my setAttribute(changedItem, "app_path", appPath of chosenApp, expressionSet)
			(mutableText's replaceCharactersInRange:itemRange withString:changedItem)
			set end of expectedAssignments to {rowIndex:matchIndex, expectedName:targetName, expectedPath:appPath of chosenApp}
		end if
	end repeat
	if epsEnabled and epsCount is 0 then error "既定XMLにEPSの項目がありません。保存していません。"
	set updatedMatches to itemRegex's matchesInString:mutableText options:0 range:{0, mutableText's |length|()}
	if (updatedMatches's |count|() as integer) is not (itemMatches's |count|() as integer) then error "更新前後の項目数が一致しません。保存していません。"
	repeat with assignment in expectedAssignments
		set updatedMatch to (updatedMatches's objectAtIndex:((rowIndex of assignment) - 1))
		set itemText to (mutableText's substringWithRange:(updatedMatch's range())) as text
		if my attributeValue(itemText, "app_name", expressionSet) is not expectedName of assignment or my attributeValue(itemText, "app_path", expressionSet) is not expectedPath of assignment then error "更新後の関連付けが一致しません。保存していません。"
	end repeat
	set summaryLines to {}
	repeat with editSpec in edits
		set i to familyIndex of editSpec
		set end of summaryLines to (item i of familyNames) & "グループ: " & (item i of changedCounts) & "項目 → " & my applicationChoiceTitle(selectedApplication of editSpec)
	end repeat
	if epsEnabled then set end of summaryLines to "EPS: " & epsCount & "項目 → " & my applicationChoiceTitle(epsApp)
	if summaryLines is {} then set summaryLines to {"すべてのグループを既定の関連付けにします。"}
	return {updatedText:mutableText as text, changeSummary:my joinText(summaryLines, return)}
end updateText

on whitespaceTokens(inputText)
	set parts to (current application's NSString's stringWithString:inputText)'s componentsSeparatedByCharactersInSet:(current application's NSCharacterSet's whitespaceAndNewlineCharacterSet())
	set tokens to {}
	repeat with tokenText in parts
		if tokenText as text is not "" then set end of tokens to tokenText as text
	end repeat
	return tokens
end whitespaceTokens

on findAttribute(itemText, attributeName, expressionSet)
	set nsText to current application's NSString's stringWithString:itemText
	set attributeMap to attributeExpressions of expressionSet
	set attributeRegex to attributeMap's objectForKey:attributeName
	if attributeRegex is missing value then
		set patternText to "\\s" & attributeName & "\\s*=\\s*([\"'])(.*?)\\1"
		set attributeRegex to my regexFor(patternText)
		attributeMap's setObject:attributeRegex forKey:attributeName
	end if
	set foundMatch to attributeRegex's firstMatchInString:nsText options:0 range:{0, nsText's |length|()}
	return {attributeSource:nsText, foundAttribute:foundMatch}
end findAttribute

on attributeValue(itemText, attributeName, expressionSet)
	set locationInfo to my findAttribute(itemText, attributeName, expressionSet)
	set foundMatch to foundAttribute of locationInfo
	if foundMatch is missing value then return ""
	set nsText to attributeSource of locationInfo
	set rawValue to (nsText's substringWithRange:(foundMatch's rangeAtIndex:2)) as text
	return my decodeAttribute(rawValue)
end attributeValue

on setAttribute(itemText, attributeName, attributeText, expressionSet)
	set locationInfo to my findAttribute(itemText, attributeName, expressionSet)
	set nsText to attributeSource of locationInfo
	set foundMatch to foundAttribute of locationInfo
	set replacementText to " " & attributeName & "=\"" & my encodeAttribute(attributeText) & "\""
	if foundMatch is missing value then
		set closeRegex to itemEndExpression of expressionSet
		set closeMatch to closeRegex's firstMatchInString:nsText options:0 range:{0, nsText's |length|()}
		if closeMatch is missing value then error "関連付け項目の終端が見つかりません。"
		set closeRange to closeMatch's range()
		set closeText to (nsText's substringWithRange:closeRange) as text
		return (nsText's stringByReplacingCharactersInRange:closeRange withString:(replacementText & closeText)) as text
	end if
	return (nsText's stringByReplacingCharactersInRange:(foundMatch's range()) withString:replacementText) as text
end setAttribute

on validateOpenerText(sourceText)
	if not my matchesPattern(sourceText, "<openers\\b[^>]*>") or not my matchesPattern(sourceText, "</openers\\s*>") then error "Bridgeの関連付け設定として認識できないファイルです。"
	if not my matchesPattern(sourceText, "<item\\b[^>]*>") then error "設定XMLに関連付け項目がありません。"
end validateOpenerText

on regexFor(patternText)
	set {expression, regexError} to current application's NSRegularExpression's regularExpressionWithPattern:patternText options:0 |error|:(reference)
	if expression is missing value then error (regexError's localizedDescription() as text)
	return expression
end regexFor

on matchesPattern(sourceText, patternText)
	return my expressionMatches(sourceText, my regexFor(patternText))
end matchesPattern

on expressionMatches(sourceText, expression)
	set nsText to current application's NSString's stringWithString:sourceText
	return (expression's numberOfMatchesInString:nsText options:0 range:{0, nsText's |length|()}) > 0
end expressionMatches

on readData(filePath)
	set {fileData, readError} to current application's NSData's dataWithContentsOfFile:filePath options:0 |error|:(reference)
	if fileData is missing value then error "ファイルを読み込めません。" & return & filePath & return & (readError's localizedDescription() as text)
	return fileData
end readData

on writeData(fileData, filePath)
	set {didWrite, writeError} to fileData's writeToFile:filePath options:(current application's NSDataWritingAtomic) |error|:(reference)
	if not (didWrite as boolean) then error "ファイルを保存できません。" & return & filePath & return & (writeError's localizedDescription() as text)
end writeData

on encodeAttribute(sourceText)
	set valueText to my replaceText("&", "&amp;", sourceText)
	set valueText to my replaceText("\"", "&quot;", valueText)
	set valueText to my replaceText("'", "&apos;", valueText)
	set valueText to my replaceText("<", "&lt;", valueText)
	return my replaceText(">", "&gt;", valueText)
end encodeAttribute

on decodeAttribute(sourceText)
	set valueText to my replaceText("&quot;", "\"", sourceText)
	set valueText to my replaceText("&apos;", "'", valueText)
	set valueText to my replaceText("&lt;", "<", valueText)
	set valueText to my replaceText("&gt;", ">", valueText)
	return my replaceText("&amp;", "&", valueText)
end decodeAttribute

on replaceText(searchText, replacementText, sourceText)
	return ((current application's NSString's stringWithString:sourceText)'s stringByReplacingOccurrencesOfString:searchText withString:replacementText) as text
end replaceText

on joinText(textItems, separatorText)
	return ((current application's NSArray's arrayWithArray:textItems)'s componentsJoinedByString:separatorText) as text
end joinText

on showMessage(titleText, messageText, alertStyle)
	set dialog to current application's NSAlert's alloc()'s init()
	dialog's setMessageText:titleText
	dialog's setInformativeText:messageText
	dialog's setAlertStyle:alertStyle
	dialog's addButtonWithTitle:"OK"
	dialog's runModal()
end showMessage
