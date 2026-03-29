import os
import json
import random
from flask import Flask, render_template, request, session, jsonify

app = Flask(__name__)
app.secret_key = "super_secret_shiritori_key_for_prototype"

# Load vocabulary
WORDS_FILE = os.path.join(os.path.dirname(__file__), 'data', 'words.json')
INITIAL_WORD_LIST = []

def load_words():
    global INITIAL_WORD_LIST
    try:
        with open(WORDS_FILE, 'r', encoding='utf-8') as f:
            INITIAL_WORD_LIST = json.load(f)
    except Exception as e:
        INITIAL_WORD_LIST = []

load_words()

# Kana mapping for shiritori rules
SMALL_TO_LARGE = {
    'ぁ': 'あ', 'ぃ': 'い', 'ぅ': 'う', 'ぇ': 'え', 'ぉ': 'お',
    'ゃ': 'や', 'ゅ': 'ゆ', 'ょ': 'よ',
    'っ': 'つ', 'ゎ': 'わ'
}

def get_ending_char(word):
    if not word: return ""
    idx = len(word) - 1
    # Ignore long vowels "ー" and trace back to the first valid hiragana
    while idx >= 0 and word[idx] == 'ー':
        idx -= 1
    if idx < 0: return ""
    
    char = word[idx]
    # small kana to large kana conversion
    return SMALL_TO_LARGE.get(char, char)

def is_valid_hiragana(word):
    # Validates string only contains Hiragana characters or 'ー'
    for c in word:
        if not (u'\u3040' <= c <= u'\u309F' or c == 'ー'):
            return False
    return True

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/reset", methods=["POST"])
def reset():
    session['used_words'] = []
    session['last_word'] = ""
    return jsonify({"status": "reset_ok"})

@app.route("/api/play", methods=["POST"])
def play():
    if 'used_words' not in session:
        session['used_words'] = []
    if 'last_word' not in session:
        session['last_word'] = ""

    data = request.json
    user_word = data.get('word', '').strip()

    # Base Validations
    if not user_word:
        return jsonify({"error": "単語を入力してください。"}), 400
    if not is_valid_hiragana(user_word):
        return jsonify({"error": "ひらがなのみで入力してください。"}), 400
    if user_word not in INITIAL_WORD_LIST:
        return jsonify({"error": "その単語は辞書にありません。（サンプルのため収録語に限りがあります）"}), 400

    used_words = session['used_words']
    last_word = session['last_word']

    # Rule checks for game over
    if user_word in used_words:
        return jsonify({
            "status": "user_lost", 
            "reason": f"「{user_word}」はすでに使われています！", 
            "user_word": user_word, 
            "system_word": None
        })
    
    # Check if word properly connects
    if last_word != "":
        expected_start = get_ending_char(last_word)
        actual_start = user_word[0]
        if actual_start != expected_start:
            return jsonify({
                "status": "user_lost", 
                "reason": f"前回の単語が「{expected_start}」で終わっているため、「{expected_start}」から始まる単語を入力してください！", 
                "user_word": user_word, 
                "system_word": None
            })
    
    # Check if ends with ん
    if get_ending_char(user_word) == 'ん' or user_word.endswith('ん'):
        used_words.append(user_word)
        session['used_words'] = used_words
        return jsonify({
            "status": "user_lost", 
            "reason": f"「ん」がつきました！", 
            "user_word": user_word, 
            "system_word": None
        })

    # Record valid user move
    used_words.append(user_word)

    # System Turn
    next_char = get_ending_char(user_word)
    
    # Find words matching start character and haven't been used yet
    candidates = [w for w in INITIAL_WORD_LIST if w.startswith(next_char) and w not in used_words]
    
    if not candidates:
        session['used_words'] = used_words
        return jsonify({
            "status": "user_won", 
            "reason": f"「{next_char}」から始まる言葉が見つかりません！あなたの勝ちです！", 
            "user_word": user_word, 
            "system_word": None
        })
    
    # Prioritize not self-terminating
    safe_candidates = [w for w in candidates if not w.endswith('ん') and get_ending_char(w) != 'ん']
    if safe_candidates:
        system_word = random.choice(safe_candidates)
    else:
        system_word = random.choice(candidates)
        
    used_words.append(system_word)
    session['used_words'] = used_words
    session['last_word'] = system_word
    session.modified = True
    
    # Check if system hit terminal ん
    if get_ending_char(system_word) == 'ん' or system_word.endswith('ん'):
        return jsonify({
            "status": "user_won", 
            "reason": f"システムが「ん」で終わる単語（{system_word}）を返したため、あなたの勝ちです！", 
            "user_word": user_word, 
            "system_word": system_word
        })
    
    return jsonify({
        "status": "playing", 
        "user_word": user_word, 
        "system_word": system_word
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
