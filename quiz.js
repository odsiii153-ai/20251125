(function () { // 以區域作用域管理島主介紹與老師問答
  const banks = window.islandQuizBanks; // 取得四座島嶼的題庫資料
  const quizDialog = document.getElementById("quizDialog"); // 取得老師測驗視窗
  const quizSubject = document.getElementById("quizSubject"); // 取得目前測驗科目文字
  const quizTitle = document.getElementById("quizTitle"); // 取得測驗標題元素
  const quizProgress = document.getElementById("quizProgress"); // 取得測驗進度文字元素
  const quizProgressBar = document.getElementById("quizProgressBar"); // 取得測驗進度條元素
  const quizQuestion = document.getElementById("quizQuestion"); // 取得題目文字元素
  const quizAnswers = document.getElementById("quizAnswers"); // 取得答案選項容器
  const quizFeedback = document.getElementById("quizFeedback"); // 取得答題回饋文字元素
  const quizContinue = document.getElementById("quizContinue"); // 取得下一題或完成按鈕
  const storyDialog = document.getElementById("storyDialog"); // 取得 NPC 介紹視窗
  const storyTitle = document.getElementById("storyTitle"); // 取得 NPC 介紹標題
  const storyDescription = document.getElementById("storyDescription"); // 取得 NPC 介紹內文
  const storyClose = document.getElementById("storyClose"); // 取得介紹視窗關閉按鈕
  const storyAction = document.getElementById("storyAction"); // 取得介紹視窗繼續按鈕
  let activeIslandIndex = -1; // 記錄目前作答的島嶼索引
  let roundQuestions = []; // 儲存本回合隨機抽出的五道題目
  let questionIndex = 0; // 記錄目前作答題目索引
  let correctCount = 0; // 記錄本回合答對題數
  let answered = false; // 記錄目前題目是否已作答
  let resultShown = false; // 記錄是否已顯示本回合測驗結果
  let quizFocusReturn = null; // 保存開啟測驗前的鍵盤焦點
  let storyFocusReturn = null; // 保存開啟介紹前的鍵盤焦點
  window.islandQuizCompleted = [false, false, false, false]; // 記錄四座島嶼老師測驗是否各自全對
  window.islandInteractionOpen = false; // 初始化 NPC 對話與測驗的移動鎖定狀態
  function shuffle(items) { // 使用 Fisher-Yates 方法均勻洗牌
    const shuffled = items.slice(); // 複製題目或選項避免修改原始題庫
    for (let i = shuffled.length - 1; i > 0; i -= 1) { // 從陣列尾端逐項交換
      const target = Math.floor(Math.random() * (i + 1)); // 隨機選取尚未固定的位置
      const value = shuffled[i]; // 暫存目前位置的內容
      shuffled[i] = shuffled[target]; // 將隨機位置內容移至目前位置
      shuffled[target] = value; // 將暫存內容移至隨機位置
    } // 結束 Fisher-Yates 洗牌
    return shuffled; // 回傳洗牌後的新陣列
  } // 結束洗牌程序
  function updateProgress() { // 更新目前答題題數、分數與進度條
    quizProgress.textContent = "第 " + (questionIndex + 1) + " / 5 題　・　目前答對 " + correctCount + " 題"; // 顯示五題答題進度與得分
    quizProgressBar.style.width = (questionIndex / 5) * 100 + "%"; // 以已作答題數更新進度條
  } // 結束答題進度更新
  function getActiveBank() { // 依島嶼識別碼取得目前使用的題庫
    return banks.find(function (bank) { return bank.islandIndex === activeIslandIndex; }); // 不依賴題庫陣列排列順序尋找島嶼資料
  } // 結束目前題庫查找
  function renderQuestion() { // 呈現目前題目與四個隨機排列選項
    const question = roundQuestions[questionIndex]; // 讀取目前題目資料
    const bank = getActiveBank(); // 取得目前島嶼的題庫名稱
    answered = false; // 允許回答新題目
    resultShown = false; // 清除前一題或結果畫面狀態
    quizTitle.textContent = bank.name + "老師小測驗"; // 顯示目前島嶼老師測驗標題
    quizQuestion.textContent = question.prompt; // 顯示目前題目
    quizFeedback.textContent = ""; // 清除前一題答題回饋
    quizAnswers.replaceChildren(); // 移除上一題的選項按鈕
    quizContinue.hidden = true; // 尚未作答前隱藏下一題按鈕
    for (let i = 0; i < question.options.length; i += 1) { // 逐一建立四個答案選項
      const option = question.options[i]; // 讀取目前選項文字
      const button = document.createElement("button"); // 建立可鍵盤操作的答案按鈕
      button.className = "answer-option"; // 套用答案選項樣式
      button.type = "button"; // 避免按鈕提交任何表單
      button.dataset.answer = option === question.answer ? "correct" : "incorrect"; // 預先標記此選項是否為正確答案
      button.textContent = String.fromCharCode(65 + i) + "　" + option; // 顯示選項英文字母與內容
      button.addEventListener("click", function () { // 接收玩家選取答案
        answerQuestion(button, option, question); // 驗證選擇並顯示正確答案
      }); // 結束答案按鈕事件
      quizAnswers.appendChild(button); // 將答案按鈕加入測驗視窗
    } // 結束答案選項建立
    updateProgress(); // 更新本題進度文字與進度條
  } // 結束題目呈現程序
  function answerQuestion(selectedButton, selectedOption, question) { // 驗證選項並明確顯示標準答案
    if (answered) return; // 防止同一題被重複計分
    answered = true; // 鎖定本題避免重複作答
    const buttons = quizAnswers.querySelectorAll(".answer-option"); // 取得目前所有答案按鈕
    for (let i = 0; i < buttons.length; i += 1) { // 停用選項並標示正確答案
      buttons[i].disabled = true; // 防止作答後再次更換答案
      if (buttons[i].dataset.answer === "correct") buttons[i].classList.add("is-correct"); // 將標準答案標示為綠色
    } // 結束答案按鈕狀態更新
    if (selectedOption === question.answer) { // 判斷本題是否答對
      correctCount += 1; // 累計答對題數
      quizFeedback.textContent = "答對了！正確答案是「" + question.answer + "」。"; // 顯示答對結果與答案
    } else { // 玩家選擇錯誤時顯示答案
      selectedButton.classList.add("is-wrong"); // 將錯誤選項標示為紅色
      quizFeedback.textContent = "答錯了，正確答案是「" + question.answer + "」。看完解答後繼續下一題。"; // 清楚揭示正確答案後再繼續
    } // 結束答題結果判斷
    quizContinue.textContent = questionIndex === 4 ? "查看測驗結果" : "下一題"; // 設定前四題或第五題的後續操作文字
    quizContinue.hidden = false; // 作答後顯示下一題按鈕
  } // 結束答案驗證程序
  function showResult() { // 顯示五題回合結果並依全對狀態發放印章
    const bank = getActiveBank(); // 取得目前島嶼的名稱
    resultShown = true; // 設定已進入測驗結果畫面
    quizProgress.textContent = "本回合答對 " + correctCount + " / 5 題"; // 顯示本回合最終分數
    quizProgressBar.style.width = "100%"; // 將答題進度條填滿
    quizQuestion.textContent = correctCount === 5 ? "太棒了！你完全掌握了這座島的知識。" : "再挑戰一次，五題全部答對才能取得這座島的印章。"; // 顯示成功訊息或重試條件
    quizAnswers.replaceChildren(); // 清除答題選項以呈現結果
    quizFeedback.textContent = correctCount === 5 ? "已獲得「" + bank.name + "」集章！" : "答錯的題目已在作答後顯示正確答案，本回合不發放印章。"; // 明確顯示集章獎勵或未通過狀態
    quizContinue.textContent = correctCount === 5 ? "返回小島" : "重新挑戰五題"; // 設定關閉結果或重新測驗按鈕
    if (correctCount === 5) { // 確認玩家五題全對
      window.islandQuizCompleted[activeIslandIndex] = true; // 記錄此島測驗已全數通過
      if (window.awardIslandStamp) window.awardIslandStamp(activeIslandIndex); // 立即將對應地面印章變綠
    } // 結束全對集章獎勵
  } // 結束五題結果顯示
  function continueQuiz() { // 前往下一題、顯示結果或重新挑戰
    if (resultShown) { // 確認目前正顯示測驗結果
      if (correctCount === 5) closeQuiz(); // 五題全對後返回小島場景
      else startQuiz(activeIslandIndex); // 未全對時重新抽取五道題目
      return; // 結束結果畫面的按鈕處理
    } // 結束結果畫面判斷
    if (questionIndex < 4) { // 確認仍有尚未作答的題目
      questionIndex += 1; // 移至下一題
      renderQuestion(); // 顯示下一道隨機題目
      return; // 結束下一題處理
    } // 結束題目索引判斷
    showResult(); // 五題作答完畢後顯示總成績
  } // 結束測驗繼續處理
  function startQuiz(islandIndex) { // 隨機抽取五題並開啟指定島嶼測驗
    const bank = banks && banks.find(function (item) { return item.islandIndex === islandIndex; }); // 依島嶼索引尋找題庫
    if (!bank || bank.questions.length < 5) { // 檢查題庫是否存在且題數足夠
      throw new Error("找不到島嶼題庫或可用題目不足，無法開始測驗。"); // 明確回報題庫設定錯誤
    } // 結束題庫資料檢查
    activeIslandIndex = islandIndex; // 記錄目前測驗島嶼
    roundQuestions = shuffle(bank.questions).slice(0, 5).map(function (row) { // 不重複抽取五題並打亂每題選項
      const options = shuffle(row.slice(1)); // 洗牌標準答案與三個干擾選項
      return { prompt: row[0], answer: row[1], options: options }; // 建立測驗引擎所需的題目物件
    }); // 結束五題抽選與選項洗牌
    questionIndex = 0; // 重設本回合題目索引
    correctCount = 0; // 重設本回合答對數
    quizFocusReturn = document.activeElement; // 保存開啟測驗前的按鈕或目前焦點
    quizSubject.textContent = bank.subject; // 顯示目前島嶼測驗科目
    quizTitle.textContent = bank.name + "老師小測驗"; // 顯示目前島嶼與老師測驗名稱
    quizDialog.hidden = false; // 顯示測驗視窗
    window.islandInteractionOpen = true; // 暫停玩家移動並鎖定場景鍵盤操作
    document.getElementById("quizClose").focus(); // 將鍵盤焦點移入測驗對話框
    renderQuestion(); // 顯示隨機抽取的第一題
  } // 結束老師測驗啟動程序
  function closeQuiz() { // 關閉測驗並恢復小島操作
    quizDialog.hidden = true; // 隱藏測驗視窗
    window.islandInteractionOpen = false; // 解除場景移動鎖定
    if (quizFocusReturn && quizFocusReturn.isConnected && quizFocusReturn.getClientRects().length > 0) quizFocusReturn.focus(); // 關閉測驗後還原原本可見的操作焦點
    quizFocusReturn = null; // 清除暫存焦點
  } // 結束測驗關閉程序
  function closeStory() { // 關閉島主或動物 NPC 介紹
    storyDialog.hidden = true; // 隱藏 NPC 介紹視窗
    window.islandInteractionOpen = false; // 解除場景移動鎖定
    if (storyFocusReturn && storyFocusReturn.isConnected && storyFocusReturn.getClientRects().length > 0) storyFocusReturn.focus(); // 關閉介紹後還原原本可見的操作焦點
    storyFocusReturn = null; // 清除暫存焦點
  } // 結束 NPC 介紹關閉程序
  window.openIslandQuiz = startQuiz; // 提供老師 NPC 開啟島嶼測驗的操作入口
  window.openNpcStory = function (interaction) { // 提供島主與森林動物開啟介紹的操作入口
    storyFocusReturn = document.activeElement; // 保存開啟介紹前的焦點
    storyTitle.textContent = interaction.title || interaction.name; // 顯示島主或動物名稱
    storyDescription.textContent = interaction.description || "歡迎探索這座島嶼。"; // 顯示原創島嶼或動物介紹
    storyDialog.hidden = false; // 顯示 NPC 介紹視窗
    window.islandInteractionOpen = true; // 暫停玩家移動並鎖定場景鍵盤操作
    storyClose.focus(); // 將鍵盤焦點移入 NPC 介紹視窗
  }; // 結束 NPC 介紹入口
  quizContinue.addEventListener("click", continueQuiz); // 註冊下一題、結果與重試按鈕事件
  document.getElementById("quizClose").addEventListener("click", closeQuiz); // 註冊測驗視窗關閉按鈕
  storyClose.addEventListener("click", closeStory); // 註冊 NPC 介紹關閉按鈕
  storyAction.addEventListener("click", closeStory); // 註冊 NPC 介紹繼續探索按鈕
  document.addEventListener("keydown", function (event) { // 支援以鍵盤關閉 NPC 互動視窗
    if (event.key === "Escape" && !quizDialog.hidden) closeQuiz(); // 按下 Escape 時關閉測驗
    else if (event.key === "Escape" && !storyDialog.hidden) closeStory(); // 按下 Escape 時關閉 NPC 介紹
    else if (event.key === "Tab" && (!quizDialog.hidden || !storyDialog.hidden)) { // 將鍵盤焦點限制在開啟的互動視窗內
      const dialog = !quizDialog.hidden ? quizDialog : storyDialog; // 取得目前顯示的互動視窗
      const controls = Array.from(dialog.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex='0']")).filter(function (item) { return item.getClientRects().length > 0; }); // 篩選目前可見且可聚焦的控件
      if (!controls.length) return; // 沒有可操作控件時不改變焦點
      if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls[controls.length - 1].focus(); } // 從第一項反向循環至最後一項
      else if (!event.shiftKey && document.activeElement === controls[controls.length - 1]) { event.preventDefault(); controls[0].focus(); } // 從最後一項循環回第一項
    } // 結束焦點循環
  }); // 結束 Escape 鍵盤事件
})(); // 結束 NPC 對話與測驗流程
