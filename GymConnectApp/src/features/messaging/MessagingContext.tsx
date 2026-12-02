import {createContext,useContext,useState,useEffect,useCallback,type ReactNode} from 'react';
import {Alert} from 'react-native';
import {watchConversations,watchMessages,openChat,sendChatMessage,readMessages} from '@/services/messaging-service';
import {requireUid} from '@/services/auth-service';
import type {ChatMessage,Conversation,SendMessageInput} from './types';
type Pair=readonly [string,string];
function matches(a:readonly string[],b:readonly string[]){return a.includes(b[0])&&a.includes(b[1])&&b[0]!==b[1];}
function useMessagingData(connectedPairs:readonly Pair[]){
 const [conversations,setConversations]=useState<Conversation[]>([]);const [byChat,setByChat]=useState<Record<string,ChatMessage[]>>({});
 const fail=useCallback(()=>Alert.alert('Messages','Could not access messages. Try again.'),[]);
 useEffect(()=>watchConversations(setConversations,fail),[fail]);
 const keys=conversations.map(c=>c.id).sort().join('|');
 useEffect(()=>{const ids=keys?keys.split('|'):[];setByChat(prev=>Object.fromEntries(Object.entries(prev).filter(([id])=>ids.includes(id))));const stops=ids.map(id=>watchMessages(id,m=>setByChat(prev=>({...prev,[id]:m})),fail));return()=>stops.forEach(stop=>stop());},[keys,fail]);
 const messages=Object.values(byChat).flat();
 const isConnected=useCallback((a:string,b:string)=>connectedPairs.some(p=>matches(p,[a,b])),[connectedPairs]);
 const getConversation=useCallback((a:string,b:string)=>conversations.find(c=>matches(c.participantIds,[a,b])),[conversations]);
 const getOrCreateConversation=useCallback(async(a:string,b:string)=>{const existing=getConversation(a,b);if(existing)return existing;if(a!==requireUid()||!isConnected(a,b))return undefined;try{return await openChat(b);}catch{fail();return undefined;}},[getConversation,isConnected,fail]);
 const getConversationMessages=(id:string)=>(byChat[id]??[]).slice().sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 const sendMessage=async(input:SendMessageInput)=>{try{return await sendChatMessage(input);}catch{fail();return false;}};
 const markMessagesAsRead=useCallback((id:string,recipient:string)=>{if(recipient!==requireUid())return;void readMessages(id,byChat[id]??[]).catch(fail);},[byChat,fail]);
 const getUnreadCount=(id:string,recipient:string)=>(byChat[id]??[]).filter(m=>m.receiverId===recipient&&m.status==='sent').length;
 const getTotalUnreadCount=(uid:string)=>messages.filter(m=>m.receiverId===uid&&m.status==='sent').length;
 return {conversations,messages,isConnected,getConversation,getOrCreateConversation,getConversationMessages,sendMessage,markMessagesAsRead,getUnreadCount,getTotalUnreadCount};
}
const Context=createContext<ReturnType<typeof useMessagingData>|undefined>(undefined);
export function MessagingProvider({children,connectedPairs=[]}:{children:ReactNode;connectedPairs?:readonly Pair[]}){const value=useMessagingData(connectedPairs);return <Context.Provider value={value}>{children}</Context.Provider>;}
export function useMessaging(){const c=useContext(Context);if(!c)throw new Error('MessagingProvider missing.');return c;}
