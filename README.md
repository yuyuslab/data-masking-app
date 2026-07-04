# Data Masking & Downsizing Tool (データマスク＆軽量化ツール)

このツールは、元のデータの構造（スキーマ）を完全に維持したまま、機密情報をマスク（匿名化）し、サイズを小さく（ダウンサイジング）したファイルに変換するためのシンプルなWebアプリケーションです。

AIモデルや外部のデータ分析ツールに元の実データを学習されたり、情報漏洩が発生したりするリスクを防ぎつつ、データ構造のみを提示してAIに分析を依頼したい場合に最適です。

---

## 主な特徴 (Features)

### 1. 100% 完全なクライアントサイド動作 (100% Client-Side Security)
アップロードされたデータは**サーバーに送信されません**。ブラウザ上のJavaScriptのみでローカルに解析・マスキング・ファイル生成を行うため、オフライン環境でも安全に使用できます。

### 2. データ構造の維持 (Structure Preservation)
行数を減らし、値をマスクした後でも、データの列構成やデータ型、関係性は元のまま維持されます。

### 3. 多彩なマスキング戦略 (Smart Masking Strategies)
* **カテゴリへのマッピング (Mapped Category)**: 例: すべての「りんご」を `Cat_1` に、「ばなな」を `Cat_2` に一貫して置き換えます。AIは元の値を知ることなく、データ内の同一性や分布傾向を分析できます。
* **一貫した日付シフト (Consistent Date Shift)**: 列内のすべての日付を指定した一定のランダム日数分だけ前後にずらします。時系列の前後関係や間隔を保ったまま、実際の日付を隠すことができます。
* **数値・整数へのノイズ付加 (Numeric / Integer Noise)**: 数値に +/- 10% などの小さなノイズをランダムに追加します。大まかな数値規模を維持しつつ正確な値を隠せます。少数を生成せずに整数のみでノイズを付加することも可能です。
* **数値・整数の範囲ランダム化 (Numeric / Integer Range)**: 列内の最小値と最大値の範囲内で、ランダムな数値または整数を生成します（IDや年齢、カウントデータなどの整数構造の維持に有効）。
* **SHA-256 ハッシュ化 (Secure Hash)**: 値をハッシュ値に変換します。
* **ダミーメール・電話番号生成 (Mock Emails/Phones)**: `user_1@masked.com` や `555-0001` といった一貫したダミー形式に置き換えます。
* **オリジナル維持 (Keep Original)**: 変更せずにそのまま残します。

### 4. 軽量化 (Row Downsizing)
* **全行保持 (Keep All Rows)**
* **行数制限 (Row Limit)**: 最初の N 行のみに切り出します。
* **ランダムサンプリング (Random Sample)**: 指定した割合（%）の行をランダムに抽出します。

---

## 使い方 (How to Use)

1. ローカルサーバーを起動してアプリを開きます（ブラウザのセキュリティ制限により、`index.html`を直接ダブルクリックするとJavaScriptが正常に動作しない場合があります）。以下のいずれかの方法で起動できます：
   * **方法A (VS Codeプラグイン)**: VS Codeでこのフォルダを開き、「Live Server」などのプラグインをインストールして起動します。
   * **方法B (Pythonを使用)**: ターミナルで本ディレクトリに移動し、`python3 -m http.server 8000` を実行して `http://localhost:8000` をブラウザで開きます。
   * **方法C (Vite/Node.jsを使用)**: ターミナルで `npm install` を実行したのち、`npm run dev` でローカル開発サーバーを起動して開きます。
2. **「1. Select Data File」** で、変換したいファイル（CSV、JSON、Excel `.xlsx` / `.xls`）を選択します。
   ![Upload Section](upload_section.png)
3. アップロード完了後、**「2. Configure Rules」** で行数の削減設定や、各列に対するマスキングルールを選択します。
   ![Configuration Section](config_section.png)
4. 画面右側の **「3. Preview & Export」** で、元のデータ（Original Input）と変換後のデータ（Masked Output）を縦に並べて確認（プレビュー）します。
   ![Preview Section](preview_section.png)
5. 出力形式（CSV、XLSX、JSON）を選択し、**「Apply & Download File」** をクリックしてファイルを保存します。

<br>
<hr>
<br>

# Data Masking & Downsizing Tool

This tool is a simple web application that converts original data files into smaller, masked files while keeping the original data structure (schema) intact. 

It is designed to let AI models or external analysts examine your data structure without exposing or training on your sensitive, real-world data.

---

## Key Features

### 1. 100% Client-Side Operation
Your data is **never uploaded to any server**. All parsing, masking, and file generation happen entirely in your browser's memory using vanilla JavaScript. It is safe to use even when offline.

### 2. Structure Preservation
The column headers, inferred data types, and logical relationships are preserved after downsizing and masking, allowing AI to accurately grasp your database schema.

### 3. Diverse Masking Strategies
* **Mapped Category/Text**: Maps original text to consistent values (e.g., all occurrences of `"Apple"` become `"Cat_1"`, `"Banana"` becomes `"Cat_2"`). This preserves the distribution patterns for AI to analyze.
* **Consistent Date Shift**: Shifts dates in a column by a consistent offset of days. This hides the actual calendar dates while preserving chronological order and intervals.
* **Numeric / Integer Noise**: Adds a small random noise (+/- 10%) to numerical fields, obscuring actual metrics while maintaining numerical scale. Integer values can be kept as integers without creating decimals.
* **Numeric / Integer Range**: Generates random numbers or integers within the original column's minimum and maximum range (great for ID, age, and count columns).
* **Secure Hash (SHA-256)**: Converts text into secure hashes.
* **Mock Emails/Phones**: Consistently replaces email/phone values with mock entries like `user_1@masked.com` or `555-0001`.
* **Keep Original**: Retains values as-is.

### 4. Row Downsizing
* **Keep All Rows**: Processes the entire dataset.
* **Row Limit**: Truncates data to the first N rows.
* **Random Sample**: Takes a random percentage (%) of rows from the original dataset.

---

## How to Use

1. Launch a local web server to open the application (due to browser security constraints, JavaScript files might not load properly if you double-click `index.html` directly). You can use any of the following methods:
   * **Option A (VS Code Plugin)**: Open this directory in VS Code and use the "Live Server" extension to launch it.
   * **Option B (Python)**: Open your terminal in this directory, run `python3 -m http.server 8000`, and open `http://localhost:8000` in your web browser.
   * **Option C (Vite/Node.js)**: Run `npm install` and then `npm run dev` in your terminal to start the local Vite development server.
2. Select your data file (CSV, JSON, Excel `.xlsx`/`.xls`) in **"1. Select Data File"**.
   ![Upload Section](upload_section.png)
3. Under **"2. Configure Rules"**, configure downsampling and assign masking rules to columns.
   ![Configuration Section](config_section.png)
4. Review the real-time preview of **Original Input** vs. **Masked Output** stacked vertically under **"3. Preview & Export"**.
   ![Preview Section](preview_section.png)
5. Select your export format (CSV, XLSX, JSON) and click **"Apply & Download File"** to save your sanitized dataset.

---

## 免責事項 (Disclaimer)

### 日本語
本アプリケーションの使用、または使用不能に関連して生じた、データ漏洩、AIモデルによるデータ学習、またはその他のいかなる直接的・間接的な損害やリスクについて、開発者（作者）は一切の責任を負いません。本ツールの利用は、すべて利用者ご自身の責任において行ってください。

### English
The developer (creator) of this application assumes no responsibility or liability for any data leakage, AI model training/usage, or any other direct or indirect risks and damages associated with the use or inability to use this application. Use this tool entirely at your own risk.

---

## ライセンス (License)
このプロジェクトは **Unlicense** ライセンスのもとでパブリックドメインとしてリリースされています。詳細は [LICENSE](LICENSE) ファイルをご覧ください。

This project is released into the public domain under the **Unlicense** license. See the [LICENSE](LICENSE) file for details.
