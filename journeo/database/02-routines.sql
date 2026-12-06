DELIMITER //

CREATE TRIGGER calculate_total_days_before_insert BEFORE INSERT ON trips
FOR EACH ROW SET NEW.total_days = COALESCE(DATEDIFF(NEW.end_date, NEW.start_date) + 1, NEW.total_days)//

CREATE TRIGGER prevent_overlapping_trips BEFORE INSERT ON trips FOR EACH ROW
BEGIN
    IF EXISTS (SELECT 1 FROM trips WHERE user_id = NEW.user_id
               AND start_date <= NEW.end_date AND end_date >= NEW.start_date) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Trip dates overlap with an existing trip!';
    END IF;
END//

CREATE PROCEDURE create_trip_with_data(
    IN p_user_id INT, IN p_title VARCHAR(255), IN p_description TEXT,
    IN p_destination VARCHAR(255), IN p_start_date DATE, IN p_end_date DATE,
    IN p_is_public BOOLEAN, IN p_itinerary_json JSON)
BEGIN
    DECLARE trip_key, day_key, day_index INT DEFAULT 0;
    DECLARE day_data JSON;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    START TRANSACTION;
    INSERT INTO trips(user_id, title, description, destination, start_date, end_date, is_public, budget_estimate)
    VALUES(p_user_id, p_title, p_description, p_destination, p_start_date, p_end_date, p_is_public, 0);
    SET trip_key = LAST_INSERT_ID();
    WHILE day_index < JSON_LENGTH(p_itinerary_json) DO
        SET day_data = JSON_EXTRACT(p_itinerary_json, CONCAT('$[', day_index, ']'));
        INSERT INTO itineraries(trip_id, day_number, date)
        VALUES(trip_key, JSON_UNQUOTE(JSON_EXTRACT(day_data,'$.day')), JSON_UNQUOTE(JSON_EXTRACT(day_data,'$.date')));
        SET day_key = LAST_INSERT_ID();
        INSERT INTO activity(itinerary_id, activity_name, description, latitude, longitude, estimated_cost, cover_img, minimumDuration)
        SELECT day_key, a.name, a.description, a.latitude, a.longitude, a.price, a.picture, a.duration
        FROM JSON_TABLE(day_data, '$.activities[*]' COLUMNS (
            position_in_day FOR ORDINALITY,
            name VARCHAR(255) PATH '$.name', description TEXT PATH '$.description',
            latitude DECIMAL(10,8) PATH '$.latitude', longitude DECIMAL(11,8) PATH '$.longitude',
            price DECIMAL(10,2) PATH '$.price.amount', picture VARCHAR(255) PATH '$.pictures[0]',
            duration VARCHAR(255) PATH '$.minimumDuration'
        )) a ORDER BY a.position_in_day;
        SET day_index = day_index + 1;
    END WHILE;
    UPDATE trips SET budget_estimate = (
        SELECT COALESCE(SUM(a.estimated_cost),0) FROM activity a JOIN itineraries i USING(itinerary_id)
        WHERE i.trip_id = trip_key
    ), cover_image_url = (
        SELECT a.cover_img FROM activity a JOIN itineraries i USING(itinerary_id)
        WHERE i.trip_id = trip_key AND a.cover_img IS NOT NULL ORDER BY a.activity_id LIMIT 1
    ) WHERE trip_id = trip_key;
    COMMIT;
END//

CREATE PROCEDURE toggle_favourite(IN p_user_id INT, IN p_trip_id INT)
BEGIN
    DELETE FROM favourite WHERE user_id = p_user_id AND trip_id = p_trip_id;
    IF ROW_COUNT() > 0 THEN
        SELECT 'removed' AS action;
    ELSE
        INSERT INTO favourite(user_id,trip_id) VALUES(p_user_id,p_trip_id);
        SELECT 'added' AS action;
    END IF;
END//

CREATE PROCEDURE get_itinerary_with_activities_by_username(IN p_username VARCHAR(255), IN p_trip_id INT)
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE username = p_username) THEN
        SELECT 'User not found' AS error;
    ELSE
        SELECT t.trip_id, t.title AS trip_name, t.destination, t.cover_image_url AS trip_cover_image,
               t.budget_estimate, t.total_days, i.itinerary_id, i.day_number, i.date AS itinerary_date,
               a.activity_id, a.activity_name, a.cover_img, a.description AS activity_description,
               a.minimumDuration, a.latitude, a.longitude, a.estimated_cost
        FROM trips t JOIN itineraries i USING(trip_id) LEFT JOIN activity a USING(itinerary_id)
        WHERE t.trip_id = p_trip_id ORDER BY i.day_number, i.itinerary_id, a.activity_id;
    END IF;
END//

CREATE PROCEDURE add_comment_and_get_all(IN p_trip_id INT, IN p_user_id INT, IN p_comment_text TEXT)
BEGIN
    INSERT INTO comment(trip_id,user_id,comment_text) VALUES(p_trip_id,p_user_id,p_comment_text);
    SELECT c.comment_id, u.username, c.comment_text, c.created_at
    FROM comment c LEFT JOIN users u USING(user_id)
    WHERE c.trip_id = p_trip_id ORDER BY c.created_at DESC;
END//

CREATE FUNCTION get_total_likes(p_trip_id INT) RETURNS INT READS SQL DATA
RETURN (SELECT COUNT(*) FROM favourite WHERE trip_id = p_trip_id)//

CREATE FUNCTION get_trip_days(p_trip_id INT) RETURNS INT READS SQL DATA
RETURN (SELECT total_days FROM trips WHERE trip_id = p_trip_id)//

CREATE FUNCTION get_trip_budget(p_trip_id INT) RETURNS DECIMAL(10,2) READS SQL DATA
RETURN (SELECT budget_estimate FROM trips WHERE trip_id = p_trip_id)//

CREATE PROCEDURE suggested_trips(IN p_trip_id INT)
BEGIN
    SELECT t.trip_id, u.username, t.title, t.destination, t.cover_image_url, t.total_days,
           t.budget_estimate, get_total_likes(t.trip_id) AS likes
    FROM trips t JOIN users u USING(user_id)
    WHERE t.is_public AND t.trip_id <> p_trip_id
      AND t.total_days BETWEEN get_trip_days(p_trip_id)-2 AND get_trip_days(p_trip_id)+2
      AND t.budget_estimate BETWEEN get_trip_budget(p_trip_id)*0.8 AND get_trip_budget(p_trip_id)*1.2
    ORDER BY likes DESC;
END//
DELIMITER ;
