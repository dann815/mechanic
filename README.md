by DK:

Initial vibe-coded exploration: https://vercel-ai-gateway-demo-hazel-two.vercel.app/

My goals:

1. One customer with two business concerns: support and money
2. Suggested prompts for the end user to get to first tokens faster.  Steer towards tools with a targeted menu of options based on the user profile (login stubbed out)
3. Profanity filter. Embed query and ground results with RAG. 
4. Model choice is nova-micro for its ~450ms TTFT and llama-3.1-8b for generating walls of text at ~2450 Tok/s and ~1750ms TTFT. 
5. Inline or batch processing evals of "does this Answer answer the user's question: <prompt>" using 1 strong model and 2+ fast/cheap models
6. Use AI SDK v6+ with StreamText and ToolLoopAgent
7. Explore frontend (i.e. Streamdown, Approvals, and AI Elements)