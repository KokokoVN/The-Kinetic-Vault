package com.rainbowforest.saleservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.Map;

/**
 * Feign client gọi trực tiếp inventory-service để lấy tồn kho thực tế theo sản phẩm.
 */
@FeignClient(name = "inventory-client", url = "${inventory.service.url:http://localhost:8820}")
public interface InventoryClient {

    @GetMapping("/admin/stock/balance/{productId}")
    List<Map<String, Object>> getStockBalances(@PathVariable("productId") Long productId);
}
