import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@/providers/AuthProvider';
import { marketRpc } from '@/lib/market/api';
export function useMarketQuery<T>(name:string,args:Record<string,unknown>={},enabled=true){
 const {user}=useAuth();const userId=user?.id;const key=JSON.stringify(args);const [attempt,setAttempt]=useState(0);
 const identity=`${userId}|${name}|${key}|${attempt}|${enabled}`;
 const [state,setState]=useState<{identity:string;data:T|null;error:unknown;loading:boolean}>({identity:'',data:null,error:null,loading:true});
 useFocusEffect(useCallback(()=>{let active=true;
  if(!userId||!enabled){setState({identity,data:null,error:null,loading:false});return;}
  setState({identity,data:null,error:null,loading:true});
  void marketRpc<T>(name,JSON.parse(key)).then(data=>{if(active)setState({identity,data,error:null,loading:false});},error=>{if(active)setState({identity,data:null,error,loading:false});});
  return()=>{active=false;};
 },[identity,userId,enabled,name,key]));
 const current=state.identity===identity;
 return {data:current?state.data:null,error:current?state.error:null,loading:!current||state.loading,refresh:useCallback(()=>setAttempt(v=>v+1),[])};
}
