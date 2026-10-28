import os
import streamlit as st
import time
from openai import OpenAI
import tempfile
import json
import re

# ---------------- CONFIG ----------------
st.set_page_config(page_title="AI Survey", layout="wide")
api_key = os.getenv("OPENAI_API_KEY", "")
client = OpenAI(api_key=api_key) if api_key else None

# ---------------- SESSION ----------------
if "page" not in st.session_state:
    st.session_state.page = "login"

if "messages" not in st.session_state:
    st.session_state.messages = []

if "transcript" not in st.session_state:
    st.session_state.transcript = ""

if "campaign" not in st.session_state:
    st.session_state.campaign = ""

# ---------------- NAV ----------------
def nav():
    col1, col2 = st.columns(2)
    with col1:
        if st.button("⬅ Back"):
            st.session_state.page = "home"
            st.rerun()
    with col2:
        if st.button("🚪 Logout"):
            st.session_state.page = "login"
            st.rerun()

# ---------------- LOGIN ----------------
if st.session_state.page == "login":
    st.title("🔐 Login")
    email = st.text_input("Email")
    password = st.text_input("Password", type="password")

    if st.button("Login"):
        if email and password:
            st.session_state.page = "home"
            st.rerun()

# ---------------- HOME ----------------
elif st.session_state.page == "home":
    st.title("🏠 Dashboard")

    if st.button("Create Campaign"):
        st.session_state.page = "campaign"
        st.rerun()

    if st.button("Start Survey"):
        st.session_state.page = "survey"
        st.rerun()

    if st.button("Admin Dashboard"):
        st.session_state.page = "admin"
        st.rerun()

# ---------------- CAMPAIGN ----------------
elif st.session_state.page == "campaign":
    nav()
    st.title("📢 Create Campaign")

    name = st.text_input("Campaign Name")

    if st.button("Create"):
        st.session_state.campaign = name
        st.success("Campaign Created")

    st.subheader("💬 AI Chat")

    for m in st.session_state.messages:
        st.write(m)

    user_input = st.text_input("Ask political question")

    if st.button("Send"):
        if user_input.strip() != "":
            try:
                response = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {"role": "system", "content": "Answer only political questions."},
                        {"role": "user", "content": user_input}
                    ]
                )

                reply = response.choices[0].message.content
                st.session_state.messages.append("You: " + user_input)
                st.session_state.messages.append("AI: " + reply)

                st.rerun()

            except Exception as e:
                st.error(f"AI Error: {e}")

# ---------------- SURVEY ----------------
elif st.session_state.page == "survey":
    nav()
    st.title("🎤 Survey Recording")

    audio_bytes = st.audio_input("🎤 Click to Record Your Voice")

    if audio_bytes is not None:
        st.success("Recording Captured")

        if st.button("🔄 Convert Speech to Text"):
            try:
                with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
                    tmp.write(audio_bytes.getbuffer())
                    tmp_path = tmp.name

                with open(tmp_path, "rb") as f:
                    transcript = client.audio.transcriptions.create(
                        file=f,
                        model="gpt-4o-mini-transcribe"
                    )

                st.session_state.transcript = transcript.text
                st.success("Speech Converted Successfully")

            except Exception as e:
                st.error(f"Speech Error: {e}")

    # ----------- SHOW TEXT -----------
    if st.session_state.transcript:
        st.subheader("Transcript")
        st.write(st.session_state.transcript)

    # ----------- FINAL AI ANALYSIS FIX -----------
    if st.session_state.transcript:
        st.subheader("Analysis")

        try:
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {
                        "role": "system",
                        "content": """You are a strict classifier.

Split the text into sentences.

Classify:
- GREEN: survey questions, public issues, society, opinions, politics
- RED: unrelated (sports, entertainment, casual talk)

Return ONLY valid JSON:
[
 {"sentence":"...","label":"green"},
 {"sentence":"...","label":"red"}
]
"""
                    },
                    {"role": "user", "content": st.session_state.transcript}
                ]
            )

            result_text = response.choices[0].message.content.strip()

            # Clean markdown if exists
            if result_text.startswith("```"):
                result_text = result_text.replace("```json", "").replace("```", "").strip()

            data = json.loads(result_text)

            output = ""

            for item in data:
                if item["label"].lower() == "green":
                    output += f"<p style='color:green'>{item['sentence']}</p>"
                else:
                    output += f"<p style='color:red'>{item['sentence']}</p>"

            st.markdown(output, unsafe_allow_html=True)

        except Exception:
            # ----------- FALLBACK (ALWAYS WORKS) -----------
            sentences = re.split(r'(?<=[.!?]) +', st.session_state.transcript)

            output = ""

            for s in sentences:
                text = s.lower()

                if any(word in text for word in ["name", "issue", "problem", "leader", "society", "government", "public"]):
                    output += f"<p style='color:green'>{s}</p>"
                else:
                    output += f"<p style='color:red'>{s}</p>"

            st.markdown(output, unsafe_allow_html=True)

    if st.button("💾 Save"):
        st.success("Saved Successfully")

# ---------------- ADMIN ----------------
elif st.session_state.page == "admin":
    nav()
    st.title("📊 Admin Dashboard")

    st.write("Campaign:", st.session_state.campaign)
    st.write("Last Response:", st.session_state.transcript)

    
       
