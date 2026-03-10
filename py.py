import google.generativeai as genai
import os

# Configure your API key
genai.configure(api_key="AIzaSyD5MUnTDnoeZqdeX768tfqgyRB3tyPPEPA")

# List all models
print("Available Models:")
for m in genai.list_models():
    # Only show models that support content generation
    if 'generateContent' in m.supported_generation_methods:
        print(f"Name: {m.name}")
        print(f"Description: {m.description}")
        print("-" * 30)