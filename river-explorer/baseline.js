/* Grand River at Grand Rapids, Michigan. USGS-04119000. Retrieved 2026-12-28 ET.
   Station https://waterdata.usgs.gov/monitoring-location/USGS-04119000/
   API https://api.waterdata.usgs.gov/ogcapi/v1/collections/
   00060 discharge (ft³/s). daily/items, statistic_id=00003, 2016-01-01 through
   2025-12-31. All 3,653 approved daily means included, 0 days missing.
   Includes 161 values flagged estimated and 18 flagged ice, 2 with both flags.
   00065 gage height (ft). continuous/items, 2018-01-01 through 2025-12-31.
   No published daily mean series. The 15-minute record starts 2017-10-01.
   Use eight full calendar years and fixed EST (UTC-05:00) per station metadata.
   Arithmetic means computed here for 2,893 complete days, each exactly 96
   approved observations. Excluded 29 partial or missing days. No gap filling.
   For each metric, pool all daily means by calendar month across the years.
   Jan to Dec, each [p25,p50,p75,day count]. Quantile p linearly interpolates
   adjacent sorted observations at zero-based index (n-1)*p (type 7).
   Historical reference only. These figures are neither USGS official normals
   nor flood thresholds. Gage height is relative to a local datum.
*/
window.grandNormal={"00065":[[3.4353,4.2776,6.01,247],[3.011,5.6489,8.3908,226],[5.4592,6.6166,7.9142,243],[5.3595,6.4146,9.2485,238],[3.4587,5.1765,7.7664,246],[2.0463,3.4462,5.2757,237],[2.3157,3.1615,3.8489,245],[1.8578,2.43,3.1447,241],[1.5473,2.0168,2.8519,240],[1.5306,2.9779,5.1015,248],[2.069,3.5305,4.9209,239],[2.4422,4.1123,5.1849,243]],"00060":[[3192.5,4095.0,6640.0,310],[2920.0,5210.0,7240.0,283],[5170.0,6420.0,8382.5,310],[5257.5,6765.0,10600.0,300],[4027.5,5070.0,7732.5,310],[2180.0,3140.0,4530.0,300],[1850.0,2600.0,3280.0,310],[1622.5,2080.0,2755.0,310],[1482.5,2030.0,2530.0,300],[1825.0,3185.0,4957.5,310],[2230.0,3760.0,5177.5,300],[2630.0,3840.0,4780.0,310]]};

window.grandPeriod={'00065':'2018–2025','00060':'2016–2025'};
