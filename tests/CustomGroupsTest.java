package id.mawi;

import java.lang.reflect.Proxy;
import java.util.*;
import net.luckperms.api.model.group.Group;

public class CustomGroupsTest {
    // LuckPerms returns the resolved parent collection, with all ancestors included.
    private static Group group(String name,Group... inherited){
        return (Group)Proxy.newProxyInstance(Group.class.getClassLoader(),new Class<?>[]{Group.class},
            (proxy,method,args)->switch(method.getName()){
                case "getName" -> name;
                case "getInheritedGroups" -> List.of(inherited);
                default -> throw new AssertionError(method.getName());
            });
    }

    public static void main(String[] args){
        Group base=group("mawi"),custom=group("Custom",base);
        Group direct=group("Sky_King",custom,base);
        Group indirect=group("Knight",direct,custom,base);
        Group staff=group("Admin",base);
        assert CustomGroups.collect(List.of(base,custom,direct,indirect,staff),null)
            .equals(List.of("knight","sky_king"));
        assert CustomGroups.collect(List.of(custom,base,group("Sky_King",base)),null).isEmpty();
        try {CustomGroups.collect(List.of(),null);throw new AssertionError("Empty manager");}
        catch(IllegalStateException expected){}
        System.out.println("LuckPerms groups: direct, nested, unrelated and removed parent checks passed");
    }
}
