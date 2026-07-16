Steps:
— Redis Server Started (You can run on Docker Desktop or install it on your machine)    
— PostgresSQL Server Needed (Install PgAdmin4)
— Need to run the backend server first (cd [folder_name] && npm run dev)
— Need to run the frontend server (cd [folder_name] && npm run dev)

Notes:
#002428

#######################################################################
Here is the easiest way to run Redis locally on Windows using Docker:
Ensure Docker Desktop is installed and running on your Windows machine.
Open PowerShell or Command Prompt.
Run this command: docker run --name local-redis -p 6379:6379 -d redis
Redis will now run in the background and match your apis-crm/.env settings (127.0.0.1:6379).
To stop it later, run docker stop local-redis (and docker start local-redis to resume).