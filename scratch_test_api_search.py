import httpx
import json

async def run_smoke_test():
    base_url = "http://127.0.0.1:8000"
    email = "test_dev_user_smoke@codeatlas.ai"
    password = "devpass123"

    print("Step 1: Authenticating to real backend server at 127.0.0.1:8000...")
    # Set a generous timeout to allow cold-start model weights loading
    async with httpx.AsyncClient(timeout=120.0) as client:
        # Register user (ignore duplicate error)
        try:
            reg_resp = await client.post(
                f"{base_url}/api/v1/auth/register",
                json={"email": email, "password": password, "role": "DEVELOPER"}
            )
            print(f"  Register Response Status: {reg_resp.status_code}")
        except Exception as e:
            print(f"  Register request failed (may already exist): {e}")

        # Log in to get token
        login_resp = await client.post(
            f"{base_url}/api/v1/auth/login",
            data={"username": email, "password": password}
        )
        if login_resp.status_code != 200:
            print(f"Error: Login failed! Status: {login_resp.status_code}")
            print(login_resp.text)
            return

        token = login_resp.json()["access_token"]
        print("  Login succeeded, JWT access token retrieved successfully.")

        # Step 2: Call the search API endpoint
        print("\nStep 2: Sending search query API request: query='checkout', top_k=5...")
        headers = {"Authorization": f"Bearer {token}"}
        search_url = f"{base_url}/api/v1/repositories/a74d172c-70c5-42da-8b52-476b55915f6b/search"
        
        import time
        start_time = time.time()
        
        response = await client.get(
            search_url,
            params={"query": "checkout", "search_type": "ALL", "top_k": 5},
            headers=headers
        )
        
        elapsed = time.time() - start_time
        print(f"  Search API response status: {response.status_code}")
        print(f"  Content-Type: {response.headers.get('content-type')}")
        print(f"  Time elapsed: {elapsed:.3f} seconds")

        if response.status_code != 200:
            print("Error: API failed! Detail:")
            print(response.text)
            return

        # Step 3: Validate results
        data = response.json()
        print("\nStep 3: Validating search response payload contract...")
        print(f"  Query in response: '{data.get('query')}'")
        chunks = data.get("retrieved_chunks", [])
        print(f"  Number of chunks returned: {len(chunks)} (expected: 5)")
        for idx, c in enumerate(chunks):
            print(f"    Match #{idx+1}: '{c.get('name')}' in file '{c.get('file_path')}' lines {c.get('start_line')}-{c.get('end_line')}")
        
        metadata = data.get("metadata", {})
        print(f"  Metadata: {json.dumps(metadata, indent=2)}")

        # Step 4: Verify other queries to ensure no 500 crashes
        queries = ["login", "payment", "authentication", "database"]
        for q in queries:
            print(f"\nStep 4: Testing query '{q}'...")
            t_start = time.time()
            resp = await client.get(
                search_url,
                params={"query": q, "search_type": "ALL", "top_k": 5},
                headers=headers
            )
            t_elapsed = time.time() - t_start
            print(f"  Status: {resp.status_code}, time: {t_elapsed:.3f}s")
            if resp.status_code == 200:
                print(f"  Retrieved count: {len(resp.json().get('retrieved_chunks', []))}")
            else:
                print(f"  Failed: {resp.text}")

if __name__ == "__main__":
    import asyncio
    asyncio.run(run_smoke_test())

