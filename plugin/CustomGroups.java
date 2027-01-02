package id.mawi;

import java.util.*;
import net.luckperms.api.LuckPermsProvider;
import net.luckperms.api.model.group.Group;
import net.luckperms.api.query.Flag;
import net.luckperms.api.query.QueryOptions;

/** Optional LuckPerms integration. Read the group graph, not a player's permissions. */
final class CustomGroups {
    static List<String> read() {
        var lp=LuckPermsProvider.get();
        var options=lp.getContextManager().getStaticQueryOptions().toBuilder()
            .flag(Flag.RESOLVE_INHERITANCE,true).build();
        return collect(lp.getGroupManager().getLoadedGroups(),options);
    }

    static List<String> collect(Collection<Group> groups,QueryOptions options) {
        if(groups.isEmpty())throw new IllegalStateException("LuckPerms groups not loaded");
        var names=new TreeSet<String>();
        for(var group:groups){
            String name=group.getName().toLowerCase(Locale.ROOT);
            if(name.equals("custom"))continue;
            for(var parent:group.getInheritedGroups(options)){
                if("custom".equalsIgnoreCase(parent.getName())){
                    names.add(name);
                    break;
                }
            }
        }
        return List.copyOf(names);
    }
}
