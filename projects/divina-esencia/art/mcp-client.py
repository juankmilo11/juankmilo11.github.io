import asyncio,json,os,sys
from pathlib import Path
from mcp import ClientSession,StdioServerParameters
from mcp.client.stdio import stdio_client
async def main():
 env=dict(os.environ);env.update(BLENDER_HOST='localhost',BLENDER_PORT='9876')
 params=StdioServerParameters(command='uvx',args=['mcp-for-blender'],env=env)
 async with stdio_client(params)as(read,write):
  async with ClientSession(read,write)as session:
   await session.initialize()
   if len(sys.argv)<2 or sys.argv[1]=='list':
    result=await session.list_tools();print(result.model_dump_json(indent=2));return
   name=sys.argv[1];args=json.loads(sys.argv[2])if len(sys.argv)>2 else {}
   if 'code_file'in args:args['code']=Path(args.pop('code_file')).read_text()
   result=await session.call_tool(name,args,read_timeout_seconds=__import__('datetime').timedelta(seconds=240))
   for part in result.content:
    if hasattr(part,'text'):print(part.text)
   if result.isError or any(getattr(part,'text','').startswith('Error executing code:') for part in result.content):raise SystemExit(1)
asyncio.run(main())
